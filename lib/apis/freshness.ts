import { NEW_API_DAYS } from "@/lib/apis/constants"

/**
 * "New API" presentation rules, shared by the server (spotlight strips) and
 * client cards. Client-safe: no data access here. Which APIs count as new is
 * decided on the server with one cutoff per request (`newApiCutoff` in
 * lib/apis/queries.ts); `created_at` is the approval time for submitted APIs.
 */

/**
 * Below this many saves, a new API's card shows "Save" instead of a tiny
 * count, so "1" next to "21.4K" doesn't read as unpopular before it had time
 * to grow.
 */
export const LOW_SAVES_THRESHOLD = 10

const DAY = 24 * 60 * 60 * 1000

/** "Added today" / "Added yesterday" / "Added 3d ago", from elapsed time. */
export function addedLabel(createdAt: string, now = Date.now()): string {
  const days = Math.max(0, Math.floor((now - Date.parse(createdAt)) / DAY))
  if (days === 0) return "Added today"
  if (days === 1) return "Added yesterday"
  return `Added ${days}d ago`
}

/** Hide the raw save count (new API, still under the threshold). */
export function hidesSaveCount(isNew: boolean, saves: number) {
  return isNew && saves < LOW_SAVES_THRESHOLD
}

export const NEW_BADGE_TITLE = `Added in the last ${NEW_API_DAYS} days`
