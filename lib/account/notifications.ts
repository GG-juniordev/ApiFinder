import { cookies } from "next/headers"

import { createClient } from "@/lib/supabase/server"

/**
 * The navbar bell. Two sources, merged newest first:
 *
 * - Reviews: the user's submissions an admin approved or rejected, derived
 *   from `api_submissions` (status + reviewed_at). Unread = reviewed after
 *   `profiles.notifications_seen_at`; hidden once reviewed before
 *   `profiles.notifications_cleared_at` ("Clear all").
 * - Saves: "someone saved your API" rows in `notifications`, written by a
 *   database trigger on `saved_apis` (migration 20261213000000). Unread =
 *   `read_at` is null; "Clear all" sets `dismissed_at`. Savers stay
 *   anonymous: `actor_id` isn't readable by the owner.
 *
 * Server-only (uses the request's Supabase session); RLS limits every read
 * to the user's own rows. Each source degrades to "nothing" if its
 * migration hasn't run.
 *
 * Rejections carry the admin's `review_message` (written for the
 * submitter). The admin's `review_note` is never read here: the console
 * labels it internal.
 */

type Base = {
  id: string
  /** API name. */
  name: string
  logoUrl: string | null
  /** When it happened (ISO). */
  at: string
  unread: boolean
}

export type ReviewNotification = Base & {
  kind: "review"
  status: "approved" | "rejected"
  /** Catalog slug of the published API (approved only, while it exists). */
  slug: string | null
  /** The reviewer's message to the submitter (rejections). */
  message: string | null
}

export type SaveNotification = Base & {
  kind: "save"
  /** Catalog slug of the saved API. */
  slug: string
}

export type AppNotification = ReviewNotification | SaveNotification

/** Postgres / PostgREST "column or table doesn't exist yet". */
const MISSING = new Set(["42703", "42P01", "PGRST204", "PGRST205"])

type Supabase = ReturnType<typeof createClient>

type ReadState = {
  /** False before the review notifications migration: no unread state. */
  tracked: boolean
  seenAt: string | null
  clearedAt: string | null
}

/** When the user last opened, and last cleared, their notifications. */
async function readState(supabase: Supabase): Promise<ReadState> {
  const run = (columns: string) => supabase.from("profiles").select(columns).maybeSingle()
  let { data, error } = await run("notifications_seen_at, notifications_cleared_at")
  // Without the "Clear all" column (save notifications migration not applied).
  if (error && MISSING.has(error.code ?? "")) ({ data, error } = await run("notifications_seen_at"))
  if (error) return { tracked: !MISSING.has(error.code ?? ""), seenAt: null, clearedAt: null }
  const row = data as { notifications_seen_at?: string | null; notifications_cleared_at?: string | null } | null
  return {
    tracked: true,
    seenAt: row?.notifications_seen_at ?? null,
    clearedAt: row?.notifications_cleared_at ?? null,
  }
}

const time = (iso: string) => Date.parse(iso) || 0
/** The later of two timestamps (compared as times, not strings). */
const later = (a: string | null, b: string | null) => (!a ? b : !b ? a : time(a) > time(b) ? a : b)

// -----------------------------------------------------------------------------
// Reviews (derived from api_submissions)
// -----------------------------------------------------------------------------

type ReviewRow = {
  id: string
  name: string
  status: "approved" | "rejected"
  logo_url: string | null
  review_message?: string | null
  reviewed_at: string
  apis: { slug: string; logo_url: string | null } | null
}

const REVIEW_COLUMNS = "id, name, status, logo_url, reviewed_at, apis(slug, logo_url)"

async function getReviews(supabase: Supabase, state: ReadState, limit: number): Promise<ReviewNotification[]> {
  const fetchRows = (columns: string) => {
    let query = supabase
      .from("api_submissions")
      .select(columns)
      .in("status", ["approved", "rejected"])
      .not("reviewed_at", "is", null)
    if (state.clearedAt) query = query.gt("reviewed_at", state.clearedAt)
    return query.order("reviewed_at", { ascending: false }).limit(limit)
  }
  const first = await fetchRows(`${REVIEW_COLUMNS}, review_message`)
  // Without the message column (review notifications migration not applied).
  const rows = first.error && MISSING.has(first.error.code ?? "") ? await fetchRows(REVIEW_COLUMNS) : first
  // Missing review columns (admin console migration not applied): no reviews yet.
  if (rows.error || !rows.data) return []

  return (rows.data as unknown as ReviewRow[]).map((row) => ({
    kind: "review",
    id: row.id,
    name: row.name,
    status: row.status,
    slug: row.status === "approved" ? (row.apis?.slug ?? null) : null,
    logoUrl: row.apis?.logo_url ?? row.logo_url,
    message: row.status === "rejected" ? (row.review_message?.trim() || null) : null,
    at: row.reviewed_at,
    unread: state.tracked && (!state.seenAt || time(row.reviewed_at) > time(state.seenAt)),
  }))
}

async function countUnreadReviews(supabase: Supabase, state: ReadState): Promise<number> {
  if (!state.tracked) return 0
  let query = supabase
    .from("api_submissions")
    .select("id", { count: "exact", head: true })
    .in("status", ["approved", "rejected"])
    .not("reviewed_at", "is", null)
  const after = later(state.seenAt, state.clearedAt)
  if (after) query = query.gt("reviewed_at", after)
  const { count, error } = await query
  return error ? 0 : (count ?? 0)
}

// -----------------------------------------------------------------------------
// Saves (notifications table)
// -----------------------------------------------------------------------------

type SaveRow = {
  id: string
  created_at: string
  read_at: string | null
  apis: { slug: string; name: string; logo_url: string | null } | null
}

async function getSaves(supabase: Supabase, limit: number): Promise<SaveNotification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, created_at, read_at, apis(slug, name, logo_url)")
    .eq("type", "api_saved")
    .is("dismissed_at", null)
    .order("created_at", { ascending: false })
    .limit(limit)
  if (error || !data) return []
  return (data as unknown as SaveRow[]).flatMap((row) =>
    row.apis
      ? [
          {
            kind: "save" as const,
            id: row.id,
            name: row.apis.name,
            slug: row.apis.slug,
            logoUrl: row.apis.logo_url,
            at: row.created_at,
            unread: row.read_at === null,
          },
        ]
      : []
  )
}

async function countUnreadSaves(supabase: Supabase): Promise<number> {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null)
    .is("dismissed_at", null)
  return error ? 0 : (count ?? 0)
}

// -----------------------------------------------------------------------------
// Public API
// -----------------------------------------------------------------------------

/** The latest notifications from both sources, newest first. */
export async function getNotifications(limit = 20): Promise<AppNotification[]> {
  const supabase = createClient(await cookies())
  const state = await readState(supabase)
  const [reviews, saves] = await Promise.all([getReviews(supabase, state, limit), getSaves(supabase, limit)])
  return [...reviews, ...saves].sort((a, b) => time(b.at) - time(a.at)).slice(0, limit)
}

/** Number of unread notifications (for the navbar badge). */
export async function getUnreadNotificationCount(): Promise<number> {
  const supabase = createClient(await cookies())
  const [reviews, saves] = await Promise.all([
    readState(supabase).then((state) => countUnreadReviews(supabase, state)),
    countUnreadSaves(supabase),
  ])
  return reviews + saves
}
