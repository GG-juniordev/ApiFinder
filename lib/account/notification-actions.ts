"use server"

import { cookies } from "next/headers"

import {
  getReviewNotifications,
  getUnreadNotificationCount,
  type ReviewNotification,
} from "@/lib/account/notifications"
import { getCurrentUser } from "@/lib/auth/dal"
import { limitAccount } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

/**
 * Opening the bell: returns the latest reviews (unread flags as they were
 * before opening), then marks everything read. Signed out: nothing.
 */
export async function openNotifications(): Promise<ReviewNotification[]> {
  const user = await getCurrentUser()
  if (!user) return []
  // Opening the menu writes notifications_seen_at: keep it within limits.
  if (await limitAccount(user.id)) return getReviewNotifications()
  const notifications = await getReviewNotifications()

  if (notifications.some((n) => n.unread)) {
    const supabase = createClient(await cookies())
    // Partial upsert: only this column changes on an existing profile row.
    // Fails quietly before the migration (the badge isn't shown then anyway).
    await supabase
      .from("profiles")
      .upsert({ user_id: user.id, notifications_seen_at: new Date().toISOString() })
  }
  return notifications
}

/** Unread count, for refreshing the badge without a page load. */
export async function refreshUnreadCount(): Promise<number> {
  const user = await getCurrentUser()
  if (!user) return 0
  return getUnreadNotificationCount()
}
