import { cache } from "react"
import { notFound } from "next/navigation"

import { getCurrentUser, type CurrentUser } from "@/lib/auth/dal"

/**
 * Admin access for /admin. Server-side only: the verified session email is
 * compared (trimmed, case-insensitive) against ADMIN_EMAIL, which is never
 * sent to the client. ADMIN_EMAIL holds one address or a comma-separated
 * list ("me@x.com, teammate@x.com"). Unset or empty means nobody is an admin.
 */
function adminEmails(): Set<string> {
  return new Set(
    (process.env.ADMIN_EMAIL ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  )
}

export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false
  return adminEmails().has(email.trim().toLowerCase())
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
