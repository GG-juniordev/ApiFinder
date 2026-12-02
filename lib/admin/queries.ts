import type { SupabaseClient } from "@supabase/supabase-js"

import type {
  AdminActivity,
  AdminApi,
  AdminStats,
  AdminSubmission,
} from "@/lib/admin/schemas"
import type { Language } from "@/lib/apis/constants"
import { createAdminClient } from "@/lib/supabase/admin"

/**
 * Reads for the admin console, with the service-role client (sees every
 * row, bypassing RLS). Server-only, and callers must have passed
 * requireAdmin() first: app/(admin)/layout.tsx and the page both do.
 */

/** Postgres "undefined column": the admin migration hasn't been applied yet. */
const MISSING_COLUMN = "42703"

const API_BASE =
  "id, slug, name, tagline, description, logo_url, category, protocol, auth_type, pricing, languages, docs_url, website_url, api_key_url, is_featured, popularity_score, created_at"

type ApiRow = {
  id: string
  slug: string
  name: string
  tagline: string
  description: string | null
  logo_url: string | null
  category: AdminApi["category"]
  protocol: AdminApi["protocol"]
  auth_type: AdminApi["authType"]
  pricing: AdminApi["pricing"]
  languages: Language[] | null
  docs_url: string
  website_url: string | null
  api_key_url: string | null
  is_featured: boolean
  is_sponsored?: boolean
  popularity_score: number
  created_at: string
}

export function toAdminApi(row: ApiRow): AdminApi {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description ?? "",
    logoUrl: row.logo_url,
    category: row.category,
    protocol: row.protocol,
    authType: row.auth_type,
    pricing: row.pricing,
    languages: row.languages ?? [],
    docsUrl: row.docs_url,
    websiteUrl: row.website_url,
    apiKeyUrl: row.api_key_url,
    isFeatured: row.is_featured,
    isSponsored: Boolean(row.is_sponsored),
    popularityScore: row.popularity_score,
    createdAt: row.created_at,
  }
}

export async function getAdminApis(db = createAdminClient()): Promise<AdminApi[]> {
  const run = (columns: string) =>
    db.from("apis").select(columns).order("name", { ascending: true }).limit(2000)
  let { data, error } = await run(`${API_BASE}, is_sponsored`)
  if (error?.code === MISSING_COLUMN) ({ data, error } = await run(API_BASE))
  if (error) throw new Error(`Couldn't load the catalog: ${error.message}`)
  return (data as unknown as ApiRow[]).map(toAdminApi)
}

// -----------------------------------------------------------------------------
// Users (auth.users via the Admin API)
// -----------------------------------------------------------------------------

type AuthUserLite = { id: string; email: string | null; createdAt: string; name: string | null }

/** Most recent users first. Fine for the first few thousand accounts. */
async function getUsers(db: SupabaseClient): Promise<{ users: AuthUserLite[]; total: number }> {
  const { data, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 })
  if (error) return { users: [], total: 0 }
  const users = data.users
    .map((u) => ({
      id: u.id,
      email: u.email ?? null,
      createdAt: u.created_at,
      name:
        (u.user_metadata?.full_name as string | undefined) ??
        (u.user_metadata?.name as string | undefined) ??
        null,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const total = (data as { total?: number }).total ?? users.length
  return { users, total }
}

// -----------------------------------------------------------------------------
// Submissions
// -----------------------------------------------------------------------------

const SUBMISSION_BASE =
  "id, user_id, name, tagline, description, docs_url, website_url, api_key_url, logo_url, suggested_category, protocol, auth_type, pricing, languages, wants_featured, status, created_at"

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
  suggested_category: AdminSubmission["category"]
  protocol: AdminSubmission["protocol"]
  auth_type: AdminSubmission["authType"]
  pricing: AdminSubmission["pricing"]
  languages: Language[] | null
  wants_featured: boolean | null
  status: AdminSubmission["status"]
  created_at: string
  review_note?: string | null
  review_message?: string | null
  reviewed_at?: string | null
  published_api_id?: string | null
}

const REVIEW_COLUMNS = "review_note, reviewed_at, published_api_id"

async function getSubmissionRows(db: SupabaseClient) {
  const run = (columns: string) =>
    db.from("api_submissions").select(columns).order("created_at", { ascending: false }).limit(500)
  // Newest schema first, then without the submitter message, then the base.
  let { data, error } = await run(`${SUBMISSION_BASE}, ${REVIEW_COLUMNS}, review_message`)
  if (error?.code === MISSING_COLUMN) ({ data, error } = await run(`${SUBMISSION_BASE}, ${REVIEW_COLUMNS}`))
  if (error?.code === MISSING_COLUMN) ({ data, error } = await run(SUBMISSION_BASE))
  if (error) throw new Error(`Couldn't load submissions: ${error.message}`)
  return data as unknown as SubmissionRow[]
}

// -----------------------------------------------------------------------------
// Everything the console needs, in one round of parallel queries
// -----------------------------------------------------------------------------

export type AdminData = {
  stats: AdminStats
  activity: AdminActivity[]
  submissions: AdminSubmission[]
  apis: AdminApi[]
}

const count = async (q: PromiseLike<{ count: number | null; error: unknown }>) => {
  const { count: n, error } = await q
  return error ? 0 : (n ?? 0)
}

export async function getAdminData(): Promise<AdminData> {
  const db = createAdminClient()
  const [apis, submissionRows, { users, total: totalUsers }, plans, chats, messages] =
    await Promise.all([
      getAdminApis(db),
      getSubmissionRows(db),
      getUsers(db),
      db.from("user_plans").select("user_id, plan").in("plan", ["pro", "team"]),
      count(db.from("chat_sessions").select("id", { count: "exact", head: true })),
      count(db.from("chat_messages").select("id", { count: "exact", head: true })),
    ])

  const emailById = new Map(users.map((u) => [u.id, u.email]))
  const slugById = new Map(apis.map((a) => [a.id, a.slug]))
  const paid = (plans.data ?? []) as { user_id: string; plan: string }[]
  const paidUsers = new Set(paid.map((p) => p.user_id))
  const pro = paid.filter((p) => p.plan === "pro").length
  const team = paid.filter((p) => p.plan === "team").length

  const submissions: AdminSubmission[] = submissionRows.map((row) => ({
    id: row.id,
    submitterEmail: row.user_id ? (emailById.get(row.user_id) ?? null) : null,
    priority: Boolean(row.user_id && paidUsers.has(row.user_id)),
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    docsUrl: row.docs_url,
    websiteUrl: row.website_url,
    apiKeyUrl: row.api_key_url,
    logoUrl: row.logo_url,
    category: row.suggested_category,
    protocol: row.protocol,
    authType: row.auth_type,
    pricing: row.pricing,
    languages: row.languages ?? [],
    wantsFeatured: Boolean(row.wants_featured),
    status: row.status,
    createdAt: row.created_at,
    reviewNote: row.review_note ?? null,
    reviewMessage: row.review_message ?? null,
    reviewedAt: row.reviewed_at ?? null,
    publishedSlug: row.published_api_id ? (slugById.get(row.published_api_id) ?? null) : null,
  }))
  // Review queue: pending first, paid-plan (priority) submissions at the top,
  // oldest first within each group (first come, first served).
  submissions.sort((a, b) => {
    const pendingA = a.status === "pending" ? 0 : 1
    const pendingB = b.status === "pending" ? 0 : 1
    if (pendingA !== pendingB) return pendingA - pendingB
    if (pendingA === 0) {
      if (a.priority !== b.priority) return a.priority ? -1 : 1
      return a.createdAt.localeCompare(b.createdAt)
    }
    return b.createdAt.localeCompare(a.createdAt)
  })

  const stats: AdminStats = {
    users: { total: totalUsers, pro, team, explorer: Math.max(0, totalUsers - pro - team) },
    apis: {
      total: apis.length,
      featured: apis.filter((a) => a.isFeatured).length,
      sponsored: apis.filter((a) => a.isSponsored).length,
    },
    submissions: {
      pending: submissions.filter((s) => s.status === "pending").length,
      total: submissions.length,
    },
    ai: { chats, messages },
  }

  const activity: AdminActivity[] = [
    ...users.slice(0, 8).map((u) => ({
      id: `signup-${u.id}`,
      kind: "signup" as const,
      title: u.name ?? u.email ?? "New user",
      detail: u.name ? u.email : null,
      at: u.createdAt,
    })),
    ...submissions.slice(0, 8).map((s) => ({
      id: `submission-${s.id}`,
      kind: "submission" as const,
      title: s.name,
      detail: s.submitterEmail,
      at: s.createdAt,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 10)

  return { stats, activity, submissions, apis }
}
