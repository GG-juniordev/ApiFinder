import { cache } from "react"
import { cookies } from "next/headers"

import {
  EMPTY_PROFILE,
  type Profile,
  type RecentChat,
  type Submission,
  type SubmissionStatus,
} from "@/lib/account/types"
import { normalizeBudget } from "@/lib/ai/context"
import { LANGUAGES, type Language } from "@/lib/apis/constants"
import { toApi, withApiColumns, type ApiRow } from "@/lib/apis/queries"
import type { Api } from "@/lib/apis/types"
import { getCurrentUser, type CurrentUser } from "@/lib/auth/dal"
import { createClient } from "@/lib/supabase/server"

/**
 * Reads for the account pages (dashboard, saved, submit, settings). All via
 * the user's Supabase client: RLS limits every query to their own rows.
 * Missing tables (migrations not applied yet) degrade to empty results.
 */

type ProfileRow = {
  display_name: string | null
  username: string | null
  avatar_url: string | null
  default_language: string | null
  default_package_manager: string | null
  default_budget: string | null
}

/** The signed-in user's profile (defaults when there's no row yet). */
export const getProfile = cache(async (): Promise<Profile> => {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "display_name, username, avatar_url, default_language, default_package_manager, default_budget"
    )
    .maybeSingle()
  if (error || !data) return EMPTY_PROFILE
  const row = data as ProfileRow
  return {
    displayName: row.display_name,
    username: row.username,
    avatarUrl: row.avatar_url,
    defaultLanguage: LANGUAGES.includes(row.default_language as Language)
      ? (row.default_language as Language)
      : null,
    defaultPackageManager: row.default_package_manager,
    defaultBudget: normalizeBudget(row.default_budget),
  }
})

/** Auth user with the profile's display name and avatar applied. */
export function withProfile(user: CurrentUser, profile: Profile): CurrentUser {
  return {
    ...user,
    name: profile.displayName ?? user.name,
    avatarUrl: profile.avatarUrl ?? user.avatarUrl,
  }
}

/** The signed-in user as shown in the app chrome, or null. */
export const getViewer = cache(async (): Promise<CurrentUser | null> => {
  const user = await getCurrentUser()
  if (!user) return null
  return withProfile(user, await getProfile())
})

// -----------------------------------------------------------------------------
// Saved APIs
// -----------------------------------------------------------------------------

export type SavedApi = Api & { savedAt: string }

/** The user's saved APIs, most recently saved first. */
export async function getSavedApis(limit?: number): Promise<SavedApi[]> {
  const supabase = createClient(await cookies())
  const { data, error } = await withApiColumns((columns) => {
    const query = supabase
      .from("saved_apis")
      .select(`created_at, apis(${columns})`)
      .order("created_at", { ascending: false })
    return limit ? query.limit(limit) : query
  })
  if (error || !data) return []
  return (data as unknown as { created_at: string; apis: ApiRow | null }[])
    .filter((row) => row.apis)
    .map((row) => ({ ...toApi(row.apis!), savedAt: row.created_at }))
}

export async function getSavedCount(): Promise<number> {
  const supabase = createClient(await cookies())
  const { count } = await supabase
    .from("saved_apis")
    .select("api_id", { count: "exact", head: true })
  return count ?? 0
}

// -----------------------------------------------------------------------------
// Submissions
// -----------------------------------------------------------------------------

type SubmissionRow = {
  id: string
  name: string
  tagline?: string | null
  docs_url: string
  website_url: string | null
  logo_url?: string | null
  suggested_category: string | null
  protocol?: string | null
  auth_type?: string | null
  pricing: string | null
  languages?: string[] | null
  wants_featured?: boolean | null
  status: SubmissionStatus
  created_at: string
}

const SUBMISSION_BASE =
  "id, name, docs_url, website_url, suggested_category, pricing, status, created_at"
const SUBMISSION_FULL = `${SUBMISSION_BASE}, tagline, logo_url, protocol, auth_type, languages, wants_featured`

/** The user's API submissions, newest first. */
export async function getSubmissions(): Promise<Submission[]> {
  const supabase = createClient(await cookies())
  const fetchRows = (columns: string) =>
    supabase
      .from("api_submissions")
      .select(columns)
      .order("created_at", { ascending: false })
      .limit(100)
  let { data, error } = await fetchRows(SUBMISSION_FULL)
  // 42703: migration 20261124000500 not applied yet.
  if (error?.code === "42703") ({ data, error } = await fetchRows(SUBMISSION_BASE))
  if (error || !data) return []
  return (data as unknown as SubmissionRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    tagline: row.tagline ?? null,
    docsUrl: row.docs_url,
    websiteUrl: row.website_url,
    logoUrl: row.logo_url ?? null,
    category: row.suggested_category as Submission["category"],
    protocol: (row.protocol ?? null) as Submission["protocol"],
    authType: (row.auth_type ?? null) as Submission["authType"],
    pricing: row.pricing as Submission["pricing"],
    languages: (row.languages ?? []) as Language[],
    wantsFeatured: !!row.wants_featured,
    status: row.status,
    createdAt: row.created_at,
  }))
}

// -----------------------------------------------------------------------------
// Recent AI project chats
// -----------------------------------------------------------------------------

export async function getRecentChats(limit = 5): Promise<RecentChat[]> {
  const supabase = createClient(await cookies())
  const fetchRows = (columns: string) =>
    supabase
      .from("chat_sessions")
      .select(columns)
      .order("updated_at", { ascending: false })
      .limit(limit)
  let { data, error } = await fetchRows(
    "id, title, language, budget, package_manager, agent_prompt_at, updated_at"
  )
  if (error?.code === "42703") ({ data, error } = await fetchRows("id, title, language, budget, updated_at"))
  if (error || !data) return []
  const rows = data as unknown as {
    id: string
    title: string
    language: string | null
    budget: string | null
    package_manager?: string | null
    agent_prompt_at?: string | null
    updated_at: string
  }[]

  // APIs chosen per chat (one query for all listed chats).
  const stackCounts = new Map<string, number>()
  if (rows.length) {
    const { data: items } = await supabase
      .from("project_stack_items")
      .select("session_id")
      .in(
        "session_id",
        rows.map((r) => r.id)
      )
    for (const item of (items ?? []) as { session_id: string }[]) {
      stackCounts.set(item.session_id, (stackCounts.get(item.session_id) ?? 0) + 1)
    }
  }

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    language: LANGUAGES.includes(row.language as Language) ? (row.language as Language) : null,
    budget: normalizeBudget(row.budget),
    packageManager: row.package_manager ?? null,
    stackCount: stackCounts.get(row.id) ?? 0,
    hasAgentPrompt: !!row.agent_prompt_at,
    updatedAt: row.updated_at,
  }))
}

// -----------------------------------------------------------------------------
// Dashboard extras
// -----------------------------------------------------------------------------

/**
 * Timestamps of the messages the user sent in AI project chats over the last
 * `days` days. Grouped into calendar days in the browser (the server doesn't
 * know the timezone). Read from chat messages, which always exist, rather
 * than the usage log.
 */
export async function getAiActivity(days = 14): Promise<string[]> {
  const supabase = createClient(await cookies())
  const since = new Date(Date.now() - (days + 1) * 24 * 60 * 60 * 1000).toISOString()
  const { data, error } = await supabase
    .from("chat_messages")
    .select("created_at")
    .eq("role", "user")
    .gt("created_at", since)
    .order("created_at", { ascending: true })
    .limit(5000)
  if (error || !data) return []
  return (data as { created_at: string }[]).map((row) => row.created_at)
}

// -----------------------------------------------------------------------------
// Recent activity feed
// -----------------------------------------------------------------------------

export type ActivityKind = "project" | "stack" | "prompt" | "saved" | "submission"

export type ActivityItem = {
  id: string
  kind: ActivityKind
  /** The thing acted on (API or project name). */
  subject: string
  /** Where it happened, e.g. the project an API was added to. */
  context: string | null
  href: string
  logoUrl: string | null
  at: string
}

/**
 * The user's latest actions across the app, newest first: projects started,
 * APIs added to a stack, agent prompts, saves and submissions.
 */
export async function getActivityFeed(limit = 8): Promise<ActivityItem[]> {
  const supabase = createClient(await cookies())
  const [chats, prompts, stack, saved, submissions] = await Promise.all([
    supabase
      .from("chat_sessions")
      .select("id, title, created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("chat_sessions")
      .select("id, title, agent_prompt_at")
      .not("agent_prompt_at", "is", null)
      .order("agent_prompt_at", { ascending: false })
      .limit(limit),
    supabase
      .from("project_stack_items")
      .select("id, name, logo_url, created_at, session_id, chat_sessions(title)")
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("saved_apis")
      .select("api_id, created_at, apis(name, slug, logo_url)")
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("api_submissions")
      .select("id, name, created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
  ])

  const items: ActivityItem[] = []
  for (const row of (chats.data ?? []) as { id: string; title: string; created_at: string }[]) {
    items.push({
      id: `project-${row.id}`,
      kind: "project",
      subject: row.title,
      context: null,
      href: `/ai?chat=${row.id}`,
      logoUrl: null,
      at: row.created_at,
    })
  }
  if (!prompts.error) {
    for (const row of (prompts.data ?? []) as { id: string; title: string; agent_prompt_at: string }[]) {
      items.push({
        id: `prompt-${row.id}`,
        kind: "prompt",
        subject: row.title,
        context: null,
        href: `/ai?chat=${row.id}`,
        logoUrl: null,
        at: row.agent_prompt_at,
      })
    }
  }
  for (const row of (stack.data ?? []) as unknown as {
    id: string
    name: string
    logo_url: string | null
    created_at: string
    session_id: string
    chat_sessions: { title: string } | null
  }[]) {
    items.push({
      id: `stack-${row.id}`,
      kind: "stack",
      subject: row.name,
      context: row.chat_sessions?.title ?? null,
      href: `/ai?chat=${row.session_id}`,
      logoUrl: row.logo_url,
      at: row.created_at,
    })
  }
  for (const row of (saved.data ?? []) as unknown as {
    api_id: string
    created_at: string
    apis: { name: string; slug: string; logo_url: string | null } | null
  }[]) {
    if (!row.apis) continue
    items.push({
      id: `saved-${row.api_id}`,
      kind: "saved",
      subject: row.apis.name,
      context: null,
      href: `/api/${row.apis.slug}`,
      logoUrl: row.apis.logo_url,
      at: row.created_at,
    })
  }
  for (const row of (submissions.data ?? []) as { id: string; name: string; created_at: string }[]) {
    items.push({
      id: `submission-${row.id}`,
      kind: "submission",
      subject: row.name,
      context: null,
      href: "/submit?tab=mine",
      logoUrl: null,
      at: row.created_at,
    })
  }

  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit)
}
