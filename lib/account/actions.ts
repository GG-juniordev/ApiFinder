"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"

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
import { createClient } from "@/lib/supabase/server"

export type FormResult<F extends string = string, T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string; fields?: Partial<Record<F, string>> }

const SIGNED_OUT = { ok: false as const, error: "Your session expired. Log in again." }
const NOT_MIGRATED = {
  ok: false as const,
  error: "This feature isn't set up yet (database migration missing).",
}

/** PostgREST / Postgres codes for "table or column doesn't exist yet". */
function isMissingSchema(code: string | undefined) {
  return code === "PGRST205" || code === "42P01" || code === "PGRST204" || code === "42703"
}

// -----------------------------------------------------------------------------
// Settings
// -----------------------------------------------------------------------------

export async function updateProfile(
  input: ProfileInput
): Promise<FormResult<"displayName" | "username" | "avatarUrl">> {
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) }
  }
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT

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
  if (error) return { ok: false, error: "Couldn't save your profile. Try again." }

  // Name and avatar appear in the app chrome on every page.
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function updateDefaults(input: DefaultsInput): Promise<FormResult> {
  const parsed = defaultsSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid defaults." }
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT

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
  if (error) return { ok: false, error: "Couldn't save your defaults. Try again." }
  revalidatePath("/ai")
  return { ok: true }
}

/**
 * Permanently delete the signed-in account and everything it owns (chats,
 * saved APIs, submissions…), then sign out.
 */
export async function deleteAccount(confirmation: string): Promise<FormResult> {
  if (confirmation.trim() !== "DELETE") {
    return { ok: false, error: "Type DELETE to confirm." }
  }
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT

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

  const s = parsed.data
  const supabase = createClient(await cookies())
  const row = {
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
  const insert = (values: Record<string, unknown>) =>
    supabase.from("api_submissions").insert(values).select("id, status, created_at").single()

  let { data, error } = await insert(row)
  // PGRST204: api_key_url column missing (migration 20261124000600 not applied).
  if (error?.code === "PGRST204") {
    const { api_key_url: _omit, ...withoutKeyUrl } = row
    void _omit
    ;({ data, error } = await insert(withoutKeyUrl))
  }

  if (error?.code === "23505") {
    return {
      ok: false,
      error: `You've already submitted ${s.name}.`,
      fields: { name: "You've already submitted an API with this name." },
    }
  }
  if (isMissingSchema(error?.code)) return NOT_MIGRATED
  if (error || !data) return { ok: false, error: "Couldn't submit the API. Try again." }

  const inserted = data as { id: string; status: Submission["status"]; created_at: string }
  revalidatePath("/dashboard")
  return {
    ok: true,
    data: {
      id: inserted.id,
      name: s.name,
      tagline: s.tagline,
      docsUrl: s.docsUrl,
      websiteUrl: s.websiteUrl || null,
      logoUrl: s.logoUrl || null,
      category: s.category,
      protocol: s.protocol,
      authType: s.authType,
      pricing: s.pricing,
      languages: s.languages,
      wantsFeatured: s.wantsFeatured,
      status: inserted.status,
      createdAt: inserted.created_at,
      reviewMessage: null,
    },
  }
}
