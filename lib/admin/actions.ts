"use server"

import type { SupabaseClient } from "@supabase/supabase-js"
import { revalidatePath, revalidateTag } from "next/cache"
import { z } from "zod"

import { fieldErrors } from "@/lib/account/schemas"
import type { SubmissionStatus } from "@/lib/account/types"
import { getAdminUser } from "@/lib/admin/auth"
import { notifySubmissionReviewed } from "@/lib/admin/notify"
import {
  apiInputSchema,
  rejectSchema,
  slugify,
  toApiInput,
  type AdminResult,
  type ApiField,
  type ApiInput,
} from "@/lib/admin/schemas"
import { invalidateCatalogCache } from "@/lib/ai/catalog"
import type { Language } from "@/lib/apis/constants"
import { createAdminClient } from "@/lib/supabase/admin"
import { CATALOG_TAG } from "@/lib/supabase/public"

/**
 * Admin mutations. Every action re-checks ADMIN_EMAIL on the server before
 * touching the service-role client: Server Actions are public POST
 * endpoints, so the page-level check alone isn't enough. Non-admins get a
 * generic "Not found." (nothing about the panel is revealed).
 */

const NOT_FOUND = { ok: false as const, error: "Not found." }
/** Missing column on select (42703) or write (PGRST204): migration not applied. */
const MISSING_COLUMN = new Set(["42703", "PGRST204"])
const uuid = z.uuid()

async function adminDb(): Promise<SupabaseClient | null> {
  return (await getAdminUser()) ? createAdminClient() : null
}

type Parsed = z.output<typeof apiInputSchema>

function toRow(v: Parsed, slug: string) {
  return {
    slug,
    name: v.name,
    tagline: v.tagline,
    description: v.description || v.tagline,
    logo_url: v.logoUrl || null,
    category: v.category,
    protocol: v.protocol,
    auth_type: v.authType,
    pricing: v.pricing,
    languages: v.languages,
    docs_url: v.docsUrl,
    website_url: v.websiteUrl || null,
    // A key page only makes sense for APIs that need credentials.
    api_key_url: v.authType === "None" ? null : v.apiKeyUrl || null,
    is_featured: v.isFeatured,
    is_sponsored: v.isSponsored,
  }
}

/** Insert/update, retrying without `is_sponsored` if that column isn't there yet. */
async function writeApi(
  db: SupabaseClient,
  row: ReturnType<typeof toRow>,
  id?: string
): Promise<{ data: { id: string; slug: string } | null; error: { code?: string; message: string } | null }> {
  const run = (values: Record<string, unknown>) =>
    (id ? db.from("apis").update(values).eq("id", id) : db.from("apis").insert(values))
      .select("id, slug")
      .single()
  let result = await run(row)
  if (result.error && MISSING_COLUMN.has(result.error.code ?? "")) {
    const { is_sponsored: _omit, ...rest } = row
    void _omit
    result = await run(rest)
  }
  return result as Awaited<ReturnType<typeof writeApi>>
}

/** The requested slug if free, else the name's slug with -2, -3… appended. */
async function resolveSlug(
  db: SupabaseClient,
  requested: string,
  name: string,
  excludeId?: string
): Promise<{ slug: string } | { error: string }> {
  const base = requested || slugify(name)
  const { data, error } = await db.from("apis").select("id, slug").like("slug", `${base}%`)
  if (error) return { error: "Couldn't check the slug. Try again." }
  const taken = new Set(
    (data as { id: string; slug: string }[]).filter((r) => r.id !== excludeId).map((r) => r.slug)
  )
  if (!taken.has(base)) return { slug: base }
  if (requested) return { error: `"${requested}" is already used by another API.` }
  for (let i = 2; i < 100; i++) {
    if (!taken.has(`${base}-${i}`)) return { slug: `${base}-${i}` }
  }
  return { error: "Couldn't find a free slug. Set one manually." }
}

/** Everything that shows catalog data: directory, detail pages, sitemap, AI. */
function refreshCatalog(...slugs: string[]) {
  revalidatePath("/explore")
  for (const slug of slugs) revalidatePath(`/api/${slug}`)
  revalidatePath("/sitemap.xml")
  revalidatePath("/") // landing page "Recently added" strip
  revalidatePath("/admin")
  // Cached catalog reads (lib/apis/queries.ts, lib/ai/catalog.ts, llms.txt):
  // expire now so the edit shows on the very next request.
  revalidateTag(CATALOG_TAG, { expire: 0 })
  invalidateCatalogCache()
}

function invalid(error: z.ZodError): AdminResult<never> {
  return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors<ApiField>(error) }
}

// -----------------------------------------------------------------------------
// Catalog
// -----------------------------------------------------------------------------

export async function createApi(input: ApiInput): Promise<AdminResult<{ slug: string }>> {
  const db = await adminDb()
  if (!db) return NOT_FOUND
  const parsed = apiInputSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error)

  const slug = await resolveSlug(db, parsed.data.slug, parsed.data.name)
  if ("error" in slug) return { ok: false, error: slug.error, fields: { slug: slug.error } }

  const { data, error } = await writeApi(db, { ...toRow(parsed.data, slug.slug) })
  if (error || !data) return { ok: false, error: `Couldn't create the API: ${error?.message ?? "unknown error"}` }
  refreshCatalog(data.slug)
  return { ok: true, data: { slug: data.slug } }
}

export async function updateApi(id: string, input: ApiInput): Promise<AdminResult<{ slug: string }>> {
  const db = await adminDb()
  if (!db) return NOT_FOUND
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid API." }
  const parsed = apiInputSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error)

  const { data: before } = await db.from("apis").select("slug").eq("id", id).maybeSingle()
  if (!before) return { ok: false, error: "That API no longer exists." }
  const slug = await resolveSlug(db, parsed.data.slug || (before as { slug: string }).slug, parsed.data.name, id)
  if ("error" in slug) return { ok: false, error: slug.error, fields: { slug: slug.error } }

  const { data, error } = await writeApi(db, toRow(parsed.data, slug.slug), id)
  if (error || !data) return { ok: false, error: `Couldn't save the API: ${error?.message ?? "unknown error"}` }
  refreshCatalog((before as { slug: string }).slug, data.slug)
  return { ok: true, data: { slug: data.slug } }
}

export async function setApiFlag(
  id: string,
  flag: "isFeatured" | "isSponsored",
  value: boolean
): Promise<AdminResult> {
  const db = await adminDb()
  if (!db) return NOT_FOUND
  if (!uuid.safeParse(id).success || typeof value !== "boolean") return { ok: false, error: "Invalid request." }
  const column = flag === "isFeatured" ? "is_featured" : "is_sponsored"
  const { data, error } = await db.from("apis").update({ [column]: value }).eq("id", id).select("slug").single()
  if (error && MISSING_COLUMN.has(error.code ?? "")) {
    return { ok: false, error: "Run the admin migration (20261130000000_admin_console.sql) to enable Sponsored." }
  }
  if (error || !data) return { ok: false, error: "Couldn't update the API. Try again." }
  refreshCatalog((data as { slug: string }).slug)
  return { ok: true }
}

export async function deleteApi(id: string): Promise<AdminResult> {
  const db = await adminDb()
  if (!db) return NOT_FOUND
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid API." }
  const { data: api } = await db.from("apis").select("slug").eq("id", id).maybeSingle()
  if (!api) return { ok: false, error: "That API no longer exists." }

  // Saves point at the API; remove them first so the delete isn't blocked.
  await db.from("saved_apis").delete().eq("api_id", id)
  const { error } = await db.from("apis").delete().eq("id", id)
  if (error) {
    return {
      ok: false,
      error:
        error.code === "23503"
          ? "Other records still reference this API (e.g. project stacks). Couldn't delete it."
          : `Couldn't delete the API: ${error.message}`,
    }
  }
  refreshCatalog((api as { slug: string }).slug)
  return { ok: true }
}

// -----------------------------------------------------------------------------
// Submissions
// -----------------------------------------------------------------------------

type SubmissionRow = {
  id: string
  user_id: string | null
  name: string
  tagline: string | null
  description: string | null
  docs_url: string
  website_url: string | null
  api_key_url: string | null
  logo_url: string | null
  suggested_category: ApiInput["category"] | null
  protocol: ApiInput["protocol"] | null
  auth_type: ApiInput["authType"] | null
  pricing: ApiInput["pricing"] | null
  languages: Language[] | null
  status: string
}

/**
 * Update review fields, but only while the submission is still in one of the
 * `from` statuses. The conditional update is the status-transition guard:
 * of two concurrent reviews (double click, two admins) exactly one changes
 * the row, and only that one sends the submitter an email.
 *
 * Before the migrations: retries without the submitter message (review
 * notifications migration), then with just the status (admin console
 * migration).
 */
async function markSubmission(
  db: SupabaseClient,
  id: string,
  from: SubmissionStatus[],
  values: {
    status: "approved" | "rejected"
    review_note?: string | null
    review_message?: string | null
    published_api_id?: string
  }
): Promise<{ error: { code?: string; message: string } | null; changed: boolean }> {
  const update = async (row: Record<string, unknown>) => {
    const { data, error } = await db
      .from("api_submissions")
      .update(row)
      .eq("id", id)
      .in("status", from)
      .select("id")
    return { error, changed: (data?.length ?? 0) > 0 }
  }
  const full = { ...values, reviewed_at: new Date().toISOString() }
  let result = await update(full)
  if (result.error && MISSING_COLUMN.has(result.error.code ?? "") && "review_message" in full) {
    const { review_message: _omit, ...rest } = full
    void _omit
    result = await update(rest)
  }
  if (result.error && MISSING_COLUMN.has(result.error.code ?? "")) {
    result = await update({ status: values.status })
  }
  return result
}

/**
 * Publish a submission to the catalog: insert into `apis` (unique slug),
 * mark the submission approved, then email the submitter. `input` carries
 * admin edits; without it the submission is published as submitted.
 *
 * The email is best-effort: `emailSent` reports it, and a mail failure never
 * undoes the approval.
 */
export async function approveSubmission(
  id: string,
  input?: ApiInput
): Promise<AdminResult<{ slug: string; emailSent: boolean }>> {
  const db = await adminDb()
  if (!db) return NOT_FOUND
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid submission." }

  const { data: row, error: loadError } = await db
    .from("api_submissions")
    .select(
      "id, user_id, name, tagline, description, docs_url, website_url, api_key_url, logo_url, suggested_category, protocol, auth_type, pricing, languages, status"
    )
    .eq("id", id)
    .maybeSingle()
  if (loadError || !row) return { ok: false, error: "That submission no longer exists." }
  const s = row as SubmissionRow
  if (s.status === "approved") return { ok: false, error: `${s.name} is already approved.` }

  const parsed = apiInputSchema.safeParse(
    input ??
      toApiInput({
        name: s.name,
        tagline: s.tagline ?? "",
        description: s.description ?? "",
        docsUrl: s.docs_url,
        websiteUrl: s.website_url,
        apiKeyUrl: s.api_key_url,
        logoUrl: s.logo_url,
        category: s.suggested_category ?? undefined,
        protocol: s.protocol ?? undefined,
        authType: s.auth_type ?? undefined,
        pricing: s.pricing ?? undefined,
        languages: s.languages ?? [],
      })
  )
  if (!parsed.success) {
    return {
      ok: false,
      error: "This submission needs edits before it can be published. Use Edit & approve.",
      fields: fieldErrors<ApiField>(parsed.error),
    }
  }

  const slug = await resolveSlug(db, parsed.data.slug, parsed.data.name)
  if ("error" in slug) return { ok: false, error: slug.error, fields: { slug: slug.error } }

  const { data: api, error } = await writeApi(db, toRow(parsed.data, slug.slug))
  if (error || !api) return { ok: false, error: `Couldn't publish the API: ${error?.message ?? "unknown error"}` }

  const mark = await markSubmission(db, id, ["pending", "rejected"], {
    status: "approved",
    published_api_id: api.id,
  })
  if (mark.error) {
    return { ok: false, error: `Published as /api/${api.slug}, but couldn't mark the submission approved.` }
  }
  if (!mark.changed) {
    // Another request approved it between our read and this write: drop the
    // duplicate listing we just inserted, and don't email twice.
    await db.from("apis").delete().eq("id", api.id)
    revalidatePath("/admin")
    return { ok: false, error: `${s.name} is already approved.` }
  }
  refreshCatalog(api.slug)
  revalidatePath("/dashboard")

  const emailSent = await notifySubmissionReviewed(
    db,
    { id, userId: s.user_id, apiName: parsed.data.name },
    { outcome: "approved", slug: api.slug }
  )
  return { ok: true, data: { slug: api.slug, emailSent } }
}

/**
 * Reject a pending submission and email the submitter. `message` is the
 * reason shown to the submitter (email, notifications, their submissions
 * list); `note` stays internal and is never emailed.
 */
export async function rejectSubmission(
  id: string,
  message: string,
  note: string
): Promise<AdminResult<{ emailSent: boolean }>> {
  const db = await adminDb()
  if (!db) return NOT_FOUND
  const parsed = rejectSchema.safeParse({ id, message, note })
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request." }

  const { data: row, error: loadError } = await db
    .from("api_submissions")
    .select("id, user_id, name, status")
    .eq("id", parsed.data.id)
    .maybeSingle()
  if (loadError || !row) return { ok: false, error: "That submission no longer exists." }
  const s = row as { id: string; user_id: string | null; name: string; status: SubmissionStatus }

  const mark = await markSubmission(db, s.id, ["pending"], {
    status: "rejected",
    review_note: parsed.data.note || null,
    review_message: parsed.data.message || null,
  })
  if (mark.error) return { ok: false, error: "Couldn't reject the submission. Try again." }
  revalidatePath("/admin")
  if (!mark.changed) return { ok: false, error: `${s.name} was already reviewed.` }
  revalidatePath("/dashboard")

  const emailSent = await notifySubmissionReviewed(
    db,
    { id: s.id, userId: s.user_id, apiName: s.name },
    { outcome: "rejected", reason: parsed.data.message || null }
  )
  return { ok: true, data: { emailSent } }
}
