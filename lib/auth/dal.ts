import { cache } from "react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"

export type CurrentUser = {
  id: string
  email: string | null
  name: string | null
  avatarUrl: string | null
}

/**
 * The signed-in user for this request, or `null`.
 *
 * Uses `getClaims()`, which verifies the JWT signature (locally against
 * cached keys for asymmetric-key projects), so it is safe for authorization.
 * Never use `getSession()` for this on the server: its user object is read
 * straight from the cookie and is not verified.
 *
 * `cache` dedupes calls within one render, so layouts, pages and actions can
 * all call it freely.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims) return null

  const { sub, email, user_metadata: meta } = data.claims
  return {
    id: sub,
    email: email ?? null,
    // `full_name` from email signup; `name`/`user_name` from OAuth providers.
    name: meta?.full_name ?? meta?.name ?? meta?.user_name ?? null,
    avatarUrl: meta?.avatar_url ?? null,
  }
})

/**
 * Like `getCurrentUser`, but redirects to /login when signed out.
 * Use it at the top of protected pages and Server Actions.
 */
export async function requireUser(next?: string) {
  const user = await getCurrentUser()
  if (!user) {
    redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login")
  }
  return user
}
