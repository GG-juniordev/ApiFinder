import { cache } from "react"
import { notFound } from "next/navigation"

import { getCurrentUser, type CurrentUser } from "@/lib/auth/dal"

/**
 * Owner-only access for /admin. Server-side only: the comparison uses
 * ADMIN_EMAIL (never sent to the client) against the verified session email,
 * trimmed and case-insensitive. Unset ADMIN_EMAIL means nobody is an admin.
 */
export function isAdminEmail(email: string | null | undefined) {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (!admin || !email) return false
  return email.trim().toLowerCase() === admin
}

/** The signed-in admin, or null (memoized per request). */
export const getAdminUser = cache(async (): Promise<CurrentUser | null> => {
  const user = await getCurrentUser()
  return user && isAdminEmail(user.email) ? user : null
})

/**
 * For pages and layouts: the admin, or a 404 so the route looks like it
 * doesn't exist (no redirect to /login, which would reveal it).
 */
export async function requireAdmin(): Promise<CurrentUser> {
  const admin = await getAdminUser()
  if (!admin) notFound()
  return admin
}
