import { cookies } from "next/headers"
import { NextResponse, type NextRequest } from "next/server"

import { safeRedirectPath } from "@/lib/auth/routes"
import { WELCOME_COOKIE, WELCOME_COOKIE_OPTIONS } from "@/lib/auth/welcome"
import { createClient } from "@/lib/supabase/server"

/**
 * PKCE landing point (works with Supabase's default email templates):
 * signup confirmation, password recovery, and OAuth (Google, GitHub) all
 * arrive here with a `code` that is exchanged for a session cookie.
 *
 * If the user cancels the provider consent, or opens an email link in a
 * different browser than the one that requested it (no PKCE verifier
 * cookie), the exchange fails and they're sent back to /login.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get("code")
  const next = safeRedirectPath(searchParams.get("next"))

  if (code) {
    const supabase = createClient(await cookies())
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Recovery links land on /reset-password: no greeting there.
      if (!next.startsWith("/reset-password")) {
        ;(await cookies()).set(WELCOME_COOKIE, "back", WELCOME_COOKIE_OPTIONS)
      }
      return NextResponse.redirect(new URL(next, request.url))
    }
  }

  return NextResponse.redirect(
    new URL("/login?error=auth_callback_failed", request.url)
  )
}
