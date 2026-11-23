import type { EmailOtpType } from "@supabase/supabase-js"
import { cookies } from "next/headers"
import { NextResponse, type NextRequest } from "next/server"

import { safeRedirectPath } from "@/lib/auth/routes"
import { WELCOME_COOKIE, WELCOME_COOKIE_OPTIONS } from "@/lib/auth/welcome"
import { createClient } from "@/lib/supabase/server"

/**
 * Token-hash landing point for customised Supabase email templates, e.g.
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/account
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password
 *
 * Unlike /auth/callback (PKCE code), this works even when the link is opened
 * in a different browser or device than the one that requested it.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type") as EmailOtpType | null
  const next = safeRedirectPath(searchParams.get("next"))

  if (tokenHash && type) {
    const supabase = createClient(await cookies())
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    })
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
