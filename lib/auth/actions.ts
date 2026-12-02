"use server"

import { revalidatePath } from "next/cache"
import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"

import { getCurrentUser } from "@/lib/auth/dal"
import { AFTER_LOGIN_PATH, safeRedirectPath } from "@/lib/auth/routes"
import {
  WELCOME_COOKIE,
  WELCOME_COOKIE_OPTIONS,
  type WelcomeKind,
} from "@/lib/auth/welcome"
import { clientIpKey, limitAccount, rateLimit, waitText } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"
import { EMAIL_PATTERN, MIN_PASSWORD_LENGTH } from "@/lib/auth/validation"

export type AuthField = "name" | "email" | "password" | "confirmPassword"

export type AuthFormState = {
  /** Form-level error (e.g. wrong credentials). */
  error?: string
  /** Form-level success message (e.g. "check your inbox"). */
  message?: string
  fieldErrors?: Partial<Record<AuthField, string>>
  /** Values echoed back so the form keeps them after a failed submit. */
  values?: { name?: string; email?: string }
}


function getText(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === "string" ? value.trim() : ""
}

/** Passwords are never trimmed: leading/trailing spaces are significant. */
function getPassword(formData: FormData, key = "password") {
  const value = formData.get(key)
  return typeof value === "string" ? value : ""
}

function hasErrors(fieldErrors: AuthFormState["fieldErrors"]) {
  return Object.keys(fieldErrors ?? {}).length > 0
}

/** Absolute site origin for email/OAuth redirect URLs. */
async function getOrigin() {
  const h = await headers()
  const origin = h.get("origin")
  if (origin) return origin
  const host = h.get("x-forwarded-host") ?? h.get("host")
  const protocol = h.get("x-forwarded-proto") ?? "http"
  return `${protocol}://${host}`
}

/**
 * Per-IP throttle for sign-in, sign-up and reset emails (bots, credential
 * stuffing). Returns the error text when blocked.
 */
async function authThrottle(): Promise<string | null> {
  const limited = await rateLimit("auth", await clientIpKey())
  if (limited.ok) return null
  return `Too many attempts. Try again in ${waitText(limited.retryAfter)}.`
}

/** `/auth/callback?next=…` URL that exchanges a PKCE code for a session. */
function callbackUrl(origin: string, next: string) {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`
}

/** Flag the next /explore visit to show the welcome banner once. */
async function flagWelcome(kind: WelcomeKind) {
  ;(await cookies()).set(WELCOME_COOKIE, kind, WELCOME_COOKIE_OPTIONS)
}

/* -------------------------------------------------------------------------- */
/* OAuth                                                                       */
/* -------------------------------------------------------------------------- */

const OAUTH_PROVIDERS = ["google", "github"] as const
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number]

function isOAuthProvider(value: unknown): value is OAuthProvider {
  return OAUTH_PROVIDERS.includes(value as OAuthProvider)
}

/**
 * Starts an OAuth flow (Google or GitHub). Supabase returns the provider URL;
 * after consent the provider sends the user back to /auth/callback with a
 * `code`. The provider comes from the submitting form, so it is validated
 * against an allowlist.
 */
export async function signInWithOAuth(formData: FormData) {
  const provider = formData.get("provider")
  if (!isOAuthProvider(provider)) redirect("/login?error=oauth_failed")

  const next = safeRedirectPath(formData.get("next"))
  const supabase = createClient(await cookies())
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: callbackUrl(await getOrigin(), next) },
  })

  if (error || !data.url) redirect("/login?error=oauth_failed")
  redirect(data.url)
}

/* -------------------------------------------------------------------------- */
/* Email + password                                                            */
/* -------------------------------------------------------------------------- */

export async function login(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = getText(formData, "email")
  const password = getPassword(formData)
  const next = safeRedirectPath(formData.get("next"))

  const fieldErrors: AuthFormState["fieldErrors"] = {}
  if (!EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Enter a valid email address."
  }
  if (!password) fieldErrors.password = "Enter your password."
  if (hasErrors(fieldErrors)) return { fieldErrors, values: { email } }

  const throttled = await authThrottle()
  if (throttled) return { error: throttled, values: { email } }

  const supabase = createClient(await cookies())
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return {
      error:
        error.code === "email_not_confirmed"
          ? "Confirm your email address first. Check your inbox for the link."
          : "Invalid email or password.",
      values: { email },
    }
  }

  await flagWelcome("back")
  revalidatePath("/", "layout")
  redirect(next)
}

export async function signup(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const name = getText(formData, "name")
  const email = getText(formData, "email")
  const password = getPassword(formData)
  const next = safeRedirectPath(formData.get("next"))

  const fieldErrors: AuthFormState["fieldErrors"] = {}
  if (name.length < 2) fieldErrors.name = "Enter your name."
  if (!EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Enter a valid email address."
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    fieldErrors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  if (hasErrors(fieldErrors)) return { fieldErrors, values: { name, email } }

  const throttled = await authThrottle()
  if (throttled) return { error: throttled, values: { name, email } }

  const supabase = createClient(await cookies())
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      // The confirmation link lands here and is exchanged for a session.
      emailRedirectTo: callbackUrl(await getOrigin(), next),
    },
  })

  if (error) {
    return {
      error:
        error.code === "weak_password"
          ? "That password is too weak. Try a longer, less common one."
          : error.code === "over_email_send_rate_limit"
            ? "Too many attempts. Please wait a minute and try again."
            : error.message,
      values: { name, email },
    }
  }

  // Email confirmation disabled in Supabase: the user is signed in already.
  if (data.session) {
    await flagWelcome("new")
    revalidatePath("/", "layout")
    redirect(next)
  }

  return {
    message: `We sent a confirmation link to ${email}. Open it to activate your account.`,
    values: { name, email },
  }
}

export async function logout() {
  const supabase = createClient(await cookies())
  await supabase.auth.signOut()
  revalidatePath("/", "layout")
  redirect("/login")
}

/* -------------------------------------------------------------------------- */
/* Password reset                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Sends a password-reset email. The response is identical whether or not the
 * address has an account, so it can't be used to discover registered emails.
 */
export async function requestPasswordReset(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = getText(formData, "email")
  if (!EMAIL_PATTERN.test(email)) {
    return {
      fieldErrors: { email: "Enter a valid email address." },
      values: { email },
    }
  }

  const throttled = await authThrottle()
  if (throttled) return { error: throttled, values: { email } }

  const supabase = createClient(await cookies())
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    // The recovery link signs the user in, then lands on the reset form.
    redirectTo: callbackUrl(await getOrigin(), "/reset-password"),
  })

  if (error?.code === "over_email_send_rate_limit") {
    return {
      error: "Too many attempts. Please wait a minute and try again.",
      values: { email },
    }
  }

  return {
    message: `If an account exists for ${email}, we sent a link to reset your password.`,
    values: { email },
  }
}

/** Sets a new password for the signed-in user (e.g. after a recovery link). */
export async function updatePassword(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const user = await getCurrentUser()
  if (!user) redirect("/login?next=/reset-password")
  const limited = await limitAccount(user.id)
  if (limited) return { error: limited }

  const password = getPassword(formData)
  const confirmPassword = getPassword(formData, "confirmPassword")

  const fieldErrors: AuthFormState["fieldErrors"] = {}
  if (password.length < MIN_PASSWORD_LENGTH) {
    fieldErrors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  if (confirmPassword !== password) {
    fieldErrors.confirmPassword = "Passwords don't match."
  }
  if (hasErrors(fieldErrors)) return { fieldErrors }

  const supabase = createClient(await cookies())
  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    return {
      error:
        error.code === "same_password"
          ? "Choose a password different from your current one."
          : error.code === "weak_password"
            ? "That password is too weak. Try a longer, less common one."
            : error.message,
    }
  }

  revalidatePath("/", "layout")
  redirect(`${AFTER_LOGIN_PATH}?password=updated`)
}
