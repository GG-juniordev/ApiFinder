"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { z } from "zod"

import {
  defaultsSchema,
  fieldErrors,
  profileSchema,
  submissionSchema,
  type DefaultsInput,
  type ProfileInput,
  type SubmissionField,
  type SubmissionInput,
} from "@/lib/account/schemas"
import type { Submission } from "@/lib/account/types"
import { withPackageManager } from "@/lib/ai/context"
import { getCurrentUser } from "@/lib/auth/dal"
import { getStripe } from "@/lib/billing/stripe"
import { limitAccount, rateLimit, waitText } from "@/lib/rate-limit"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

export type FormResult<F extends string = string, T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string; fields?: Partial<Record<F, string>> }

const SIGNED_OUT = {
  ok: false as const,
  error: "Your session expired. Log in again.",
}
const NOT_MIGRATED = {
  ok: false as const,
  error: "This feature isn't set up yet (database migration missing).",
}

/** PostgREST / Postgres codes for "table or column doesn't exist yet". */
function isMissingSchema(code: string | undefined) {
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    code === "PGRST204" ||
    code === "42703"
  )
}

// -----------------------------------------------------------------------------
// Settings
// -----------------------------------------------------------------------------

export async function updateProfile(
  input: ProfileInput
): Promise<FormResult<"displayName" | "username" | "avatarUrl">> {
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fields: fieldErrors(parsed.error),
    }
  }
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT
  const limited = await limitAccount(user.id)
  if (limited) return { ok: false, error: limited }

  const { displayName, username, avatarUrl } = parsed.data
  const supabase = createClient(await cookies())
  const { error } = await supabase.from("profiles").upsert({
    user_id: user.id,
    display_name: displayName || null,
    username: username || null,
    avatar_url: avatarUrl || null,
    updated_at: new Date().toISOString(),
  })
  if (error?.code === "23505") {
    return {
      ok: false,
      error: "That username is taken.",
      fields: { username: "That username is taken. Try another one." },
    }
  }
  if (isMissingSchema(error?.code)) return NOT_MIGRATED
  if (error)
    return { ok: false, error: "Couldn't save your profile. Try again." }

  // Name and avatar appear in the app chrome on every page.
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function updateDefaults(
  input: DefaultsInput
): Promise<FormResult> {
  const parsed = defaultsSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid defaults." }
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT
  const limited = await limitAccount(user.id)
  if (limited) return { ok: false, error: limited }

  // Keep the package manager consistent with the language.
  const context = withPackageManager(parsed.data)
  const supabase = createClient(await cookies())
  const { error } = await supabase.from("profiles").upsert({
    user_id: user.id,
    default_language: context.language,
    default_package_manager: context.packageManager,
    default_budget: context.budget,
    updated_at: new Date().toISOString(),
  })
  if (isMissingSchema(error?.code)) return NOT_MIGRATED
  if (error)
    return { ok: false, error: "Couldn't save your defaults. Try again." }
  revalidatePath("/ai")
  return { ok: true }
}

/**
 * Permanently delete the signed-in account and everything it owns (chats,
 * saved APIs, submissions…), then sign out.
 */
/** Subscription statuses that can still bill (anything not ended). */
const ENDED_SUBSCRIPTION = new Set(["canceled", "incomplete_expired"])

/**
 * Cancel every live Stripe subscription of the user, immediately. The Stripe
 * customer is kept (not deleted) because invoices must be retained for tax
 * purposes (see the privacy policy); it holds no data beyond billing.
 * Returns false if a cancellation failed.
 */
async function cancelSubscriptions(userId: string): Promise<boolean> {
  let customerId: string | null = null
  try {
    const { data } = await createAdminClient()
      .from("user_plans")
      .select("stripe_customer_id")
      .eq("user_id", userId)
      .maybeSingle()
    customerId =
      (data as { stripe_customer_id: string | null } | null)
        ?.stripe_customer_id ?? null
  } catch (error) {
    console.error("[account] reading billing before delete failed", error)
    return false
  }
  if (!customerId) return true

  try {
    const stripe = getStripe()
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "all",
      limit: 100,
    })
    for (const subscription of subscriptions.data) {
      if (ENDED_SUBSCRIPTION.has(subscription.status)) continue
      await stripe.subscriptions.cancel(subscription.id)
    }
    await stripe.customers.update(customerId, {
      metadata: { account_deleted_at: new Date().toISOString() },
    })
    return true
  } catch (error) {
    console.error("[account] cancelling Stripe subscriptions failed", error)
    return false
  }
}

export async function deleteAccount(confirmation: string): Promise<FormResult> {
  if (confirmation.trim() !== "DELETE") {
    return { ok: false, error: "Type DELETE to confirm." }
  }
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT

  // Stop billing first: a deleted user must never be charged again. If this
  // fails, nothing is deleted and the user can retry or contact support.
  const cancelled = await cancelSubscriptions(user.id)
  if (!cancelled) {
    return {
      ok: false,
      error:
        "We couldn't cancel your subscription, so your account wasn't deleted. Try again, or contact support and we'll do it for you.",
    }
  }

  const supabase = createClient(await cookies())
  const { error } = await supabase.rpc("delete_my_account")
  if (error) {
    console.error("[account] delete failed", error)
    return {
      ok: false,
      error:
        error.code === "PGRST202"
          ? NOT_MIGRATED.error
          : "Couldn't delete your account. Contact support and we'll do it for you.",
    }
  }
  // The auth user is gone; clear the now-invalid session cookies.
  await supabase.auth.signOut().catch(() => undefined)
  revalidatePath("/", "layout")
  return { ok: true }
}

// -----------------------------------------------------------------------------
// API submissions
// -----------------------------------------------------------------------------

type ParsedSubmission = z.output<typeof submissionSchema>

/** Form values → `api_submissions` columns (shared by submit and edit). */
function submissionColumns(s: ParsedSubmission) {
  return {
    name: s.name,
    tagline: s.tagline,
    description: s.description,
    summary: s.tagline,
    website_url: s.websiteUrl || null,
    docs_url: s.docsUrl,
    logo_url: s.logoUrl || null,
    suggested_category: s.category,
    protocol: s.protocol,
    auth_type: s.authType,
    pricing: s.pricing,
    languages: s.languages,
    wants_featured: s.wantsFeatured,
    // A credentials page only makes sense for APIs that need credentials.
    api_key_url: s.authType === "None" ? null : s.apiKeyUrl || null,
  }
}

/** The list entry for a submission the user just saved. */
function toSubmission(
  s: ParsedSubmission,
  saved: { id: string; status: Submission["status"]; created_at: string }
): Submission {
  return {
    id: saved.id,
    name: s.name,
    tagline: s.tagline,
    description: s.description,
    apiKeyUrl: s.authType === "None" ? null : s.apiKeyUrl || null,
    docsUrl: s.docsUrl,
    websiteUrl: s.websiteUrl || null,
    logoUrl: s.logoUrl || null,
    category: s.category,
    protocol: s.protocol,
    authType: s.authType,
    pricing: s.pricing,
    languages: s.languages,
    wantsFeatured: s.wantsFeatured,
    status: saved.status,
    createdAt: saved.created_at,
    reviewMessage: null,
  }
}

function duplicateName(name: string) {
  return {
    ok: false as const,
    error: `You've already submitted ${name}.`,
    fields: { name: "You've already submitted an API with this name." },
  }
}

export async function submitApi(
  input: SubmissionInput
): Promise<FormResult<SubmissionField, Submission>> {
  const parsed = submissionSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fields: fieldErrors<SubmissionField>(parsed.error),
    }
  }
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT

  const limited = await rateLimit("submitApi", user.id)
  if (!limited.ok) {
    return {
      ok: false,
      error: `You've sent a lot of submissions today. Try again in ${waitText(limited.retryAfter)}.`,
    }
  }

  const s = parsed.data
  const supabase = createClient(await cookies())
  const row = submissionColumns(s)
  const insert = (values: Record<string, unknown>) =>
    supabase
      .from("api_submissions")
      .insert(values)
      .select("id, status, created_at")
      .single()

  let { data, error } = await insert(row)
  // PGRST204: api_key_url column missing (migration 20261124000600 not applied).
  if (error?.code === "PGRST204") {
    const { api_key_url: _omit, ...withoutKeyUrl } = row
    void _omit
    ;({ data, error } = await insert(withoutKeyUrl))
  }

  if (error?.code === "23505") return duplicateName(s.name)
  if (isMissingSchema(error?.code)) return NOT_MIGRATED
  if (error || !data)
    return { ok: false, error: "Couldn't submit the API. Try again." }

  const inserted = data as {
    id: string
    status: Submission["status"]
    created_at: string
  }
  revalidatePath("/dashboard")
  return { ok: true, data: toSubmission(s, inserted) }
}

// Editing and deleting your own submissions -----------------------------------
//
// Only while it is pending or rejected: approved ones are live in the catalog.
// These run with the service-role client after verifying the session, and
// every query is pinned to the caller's own row (user_id) and an editable
// status, so they don't depend on update/delete RLS policies existing.

const EDITABLE_STATUSES = ["pending", "rejected"] as const
const uuid = z.uuid()

function adminDbOrNull() {
  try {
    return createAdminClient()
  } catch {
    return null
  }
}

const NOT_EDITABLE = {
  ok: false as const,
  error:
    "This submission was approved and is live in the catalog, so it can't be changed.",
}
const GONE = { ok: false as const, error: "That submission no longer exists." }

/**
 * Save changes to one of your submissions. A rejected one goes back to the
 * review queue: status pending, the old review cleared, submitted "now".
 */
export async function updateSubmission(
  id: string,
  input: SubmissionInput
): Promise<FormResult<SubmissionField, Submission>> {
  if (!uuid.safeParse(id).success) return GONE
  const parsed = submissionSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fields: fieldErrors<SubmissionField>(parsed.error),
    }
  }
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT
  const limited = await limitAccount(user.id)
  if (limited) return { ok: false, error: limited }
  const db = adminDbOrNull()
  if (!db)
    return {
      ok: false,
      error: "Editing isn't available right now. Try again later.",
    }

  const { data: current } = await db
    .from("api_submissions")
    .select("status")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle()
  if (!current) return GONE
  const status = (current as { status: Submission["status"] }).status
  if (status === "approved") return NOT_EDITABLE

  const s = parsed.data
  const resubmit = status === "rejected"
  const columns: Record<string, unknown> = {
    ...submissionColumns(s),
    ...(resubmit
      ? {
          status: "pending",
          created_at: new Date().toISOString(),
          reviewed_at: null,
          review_note: null,
          review_message: null,
        }
      : {}),
  }
  const update = (values: Record<string, unknown>) =>
    db
      .from("api_submissions")
      .update(values)
      .eq("id", id)
      .eq("user_id", user.id)
      .in("status", EDITABLE_STATUSES)
      .select("id, status, created_at")
      .maybeSingle()

  // Older schemas: drop the columns a migration hasn't added yet, newest first.
  let { data, error } = await update(columns)
  for (const missing of [
    ["review_message"],
    ["reviewed_at", "review_note"],
    ["api_key_url"],
  ]) {
    if (!error || !isMissingSchema(error.code)) break
    for (const column of missing) delete columns[column]
    ;({ data, error } = await update(columns))
  }

  if (error?.code === "23505") return duplicateName(s.name)
  if (error)
    return { ok: false, error: "Couldn't save your changes. Try again." }
  // No row: it was approved (or deleted) in the meantime.
  if (!data) return NOT_EDITABLE

  revalidatePath("/dashboard")
  revalidatePath("/admin")
  return {
    ok: true,
    data: toSubmission(
      s,
      data as { id: string; status: Submission["status"]; created_at: string }
    ),
  }
}

/** Delete one of your submissions while it's pending or rejected. */
export async function deleteSubmission(id: string): Promise<FormResult> {
  if (!uuid.safeParse(id).success) return GONE
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT
  const limited = await limitAccount(user.id)
  if (limited) return { ok: false, error: limited }
  const db = adminDbOrNull()
  if (!db)
    return {
      ok: false,
      error: "Deleting isn't available right now. Try again later.",
    }

  const { data, error } = await db
    .from("api_submissions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .in("status", EDITABLE_STATUSES)
    .select("id")
  if (error)
    return { ok: false, error: "Couldn't delete the submission. Try again." }
  if (!data?.length) return NOT_EDITABLE

  revalidatePath("/dashboard")
  revalidatePath("/admin")
  return { ok: true }
}
