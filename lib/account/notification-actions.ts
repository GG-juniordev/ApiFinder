"use server"

import { cookies } from "next/headers"

import {
  getNotifications,
  getUnreadNotificationCount,
  type AppNotification,
} from "@/lib/account/notifications"
import { getCurrentUser } from "@/lib/auth/dal"
import { limitAccount } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

/** Postgres / PostgREST "column or table doesn't exist yet". */
const MISSING = new Set(["42703", "42P01", "PGRST204", "PGRST205"])

/**
 * Opening the bell: returns the latest notifications (unread flags as they
 * were before opening), then marks everything read, so a notification is
 * read by the time it's clicked. Signed out: nothing.
 */
export async function openNotifications(): Promise<AppNotification[]> {
  const user = await getCurrentUser()
  if (!user) return []
  // Opening the menu writes read state: keep it within limits.
  if (await limitAccount(user.id)) return getNotifications()
  const notifications = await getNotifications()

  if (notifications.some((n) => n.unread)) {
    const supabase = createClient(await cookies())
    const now = new Date().toISOString()
    // Both fail quietly before their migrations (no unread state then).
    await Promise.all([
      // Reviews. Partial upsert: only this column changes on an existing row.
      supabase.from("profiles").upsert({ user_id: user.id, notifications_seen_at: now }),
      // Saves.
      supabase
        .from("notifications")
        .update({ read_at: now })
        .eq("user_id", user.id)
        .is("read_at", null)
        .is("dismissed_at", null),
    ])
  }
  return notifications
}

/** Unread count, for refreshing the badge without a page load. */
export async function refreshUnreadCount(): Promise<number> {
  const user = await getCurrentUser()
  if (!user) return 0
  return getUnreadNotificationCount()
}

export type ClearResult = { ok: true } | { ok: false; error: string }

/**
 * "Clear all": soft-dismisses every notification of the signed-in user
 * (and marks it read). Nothing is deleted: review notifications are hidden
 * by a cutoff on the profile, save notifications get `dismissed_at`, which
 * keeps their dedupe history so unsave/re-save can't notify again. RLS and
 * the explicit `user_id` filter scope every write to this user.
 */
export async function clearNotifications(): Promise<ClearResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Log in to manage notifications." }
  const limited = await limitAccount(user.id)
  if (limited) return { ok: false, error: limited }

  const supabase = createClient(await cookies())
  const now = new Date().toISOString()
  const [profile, unreadSaves] = await Promise.all([
    supabase
      .from("profiles")
      .upsert({ user_id: user.id, notifications_seen_at: now, notifications_cleared_at: now }),
    // read_at = coalesce(read_at, now()): only rows not read yet.
    supabase
      .from("notifications")
      .update({ read_at: now })
      .eq("user_id", user.id)
      .is("read_at", null)
      .is("dismissed_at", null),
  ])
  // After the read_at update above (it only touches undismissed rows).
  const dismissed = await supabase
    .from("notifications")
    .update({ dismissed_at: now })
    .eq("user_id", user.id)
    .is("dismissed_at", null)

  const errors = [profile.error, unreadSaves.error, dismissed.error].filter((e) => e !== null)
  if (errors.some((e) => MISSING.has(e.code ?? ""))) {
    return {
      ok: false,
      error: "Clearing notifications needs the latest database migration (20261213000000_save_notifications.sql).",
    }
  }
  if (errors.length > 0) {
    console.error("[notifications] Clear all failed:", errors)
    return { ok: false, error: "Couldn't clear your notifications. Try again." }
  }
  return { ok: true }
}
