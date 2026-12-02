import { cookies } from "next/headers"

import { createClient } from "@/lib/supabase/server"

/**
 * Review notifications: the user's submissions an admin approved or
 * rejected, derived from `api_submissions` (status + reviewed_at). Read
 * state is one timestamp, `profiles.notifications_seen_at`: reviews after it
 * are unread. Server-only (uses the request's Supabase session); RLS limits
 * every read to the user's own rows.
 *
 * Rejections carry the admin's `review_message` (written for the submitter).
 * The admin's `review_note` is never read here: the console labels it
 * internal.
 */

export type ReviewNotification = {
  id: string
  name: string
  status: "approved" | "rejected"
  /** Catalog slug of the published API (approved only, while it exists). */
  slug: string | null
  logoUrl: string | null
  /** The reviewer's message to the submitter (rejections). */
  message: string | null
  reviewedAt: string
  unread: boolean
}

/** Postgres / PostgREST "column or table doesn't exist yet". */
const MISSING = new Set(["42703", "42P01", "PGRST204", "PGRST205"])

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

/**
 * When the user last opened their notifications. `tracked: false` before the
 * migration (no unread state then, so no badge).
 */
async function seenAt(
  supabase: ReturnType<typeof createClient>
): Promise<{ tracked: boolean; at: string | null }> {
  const { data, error } = await supabase
    .from("profiles")
    .select("notifications_seen_at")
    .maybeSingle()
  if (error) return { tracked: !MISSING.has(error.code ?? ""), at: null }
  return {
    tracked: true,
    at: (data as { notifications_seen_at: string | null } | null)?.notifications_seen_at ?? null,
  }
}

function isUnread(reviewedAt: string, seen: { tracked: boolean; at: string | null }) {
  return seen.tracked && (!seen.at || reviewedAt > seen.at)
}

/** The latest reviews of the user's submissions, newest first. */
export async function getReviewNotifications(limit = 20): Promise<ReviewNotification[]> {
  const supabase = createClient(await cookies())
  const fetchRows = (columns: string) =>
    supabase
      .from("api_submissions")
      .select(columns)
      .in("status", ["approved", "rejected"])
      .not("reviewed_at", "is", null)
      .order("reviewed_at", { ascending: false })
      .limit(limit)
  const [first, seen] = await Promise.all([
    fetchRows(`${REVIEW_COLUMNS}, review_message`),
    seenAt(supabase),
  ])
  // Without the message column (review notifications migration not applied).
  const rows = first.error && MISSING.has(first.error.code ?? "") ? await fetchRows(REVIEW_COLUMNS) : first
  // Missing review columns (admin console migration not applied): no reviews yet.
  if (rows.error || !rows.data) return []

  return (rows.data as unknown as ReviewRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    status: row.status,
    slug: row.status === "approved" ? (row.apis?.slug ?? null) : null,
    logoUrl: row.apis?.logo_url ?? row.logo_url,
    message: row.status === "rejected" ? (row.review_message?.trim() || null) : null,
    reviewedAt: row.reviewed_at,
    unread: isUnread(row.reviewed_at, seen),
  }))
}

/** Number of unread reviews (for the navbar badge). */
export async function getUnreadNotificationCount(): Promise<number> {
  const supabase = createClient(await cookies())
  const seen = await seenAt(supabase)
  if (!seen.tracked) return 0
  let query = supabase
    .from("api_submissions")
    .select("id", { count: "exact", head: true })
    .in("status", ["approved", "rejected"])
    .not("reviewed_at", "is", null)
  if (seen.at) query = query.gt("reviewed_at", seen.at)
  const { count, error } = await query
  return error ? 0 : (count ?? 0)
}
