import type { NextRequest } from "next/server"

import {
  GUEST_ONLY_ROUTES,
  PROTECTED_ROUTES,
  SELF_AUTHENTICATED_ROUTES,
  matchesRoute,
  signedInDestination,
} from "@/lib/auth/routes"
import { redirectWithSession, updateSession } from "@/lib/supabase/proxy"

/**
 * Next.js 16 Proxy (formerly middleware): refreshes the Supabase session on
 * every request, then applies the access rules in lib/auth/routes.ts.
 *
 *   signed out + protected  → /login?next=<original path>
 *   signed in  + guest-only → `next` (if safe) or /explore
 *   anything else (e.g. /pricing, /auth/*) → passes through
 *
 * Pages still verify the user themselves (lib/auth/dal.ts); this is the first
 * line of defence, not the only one.
 */
export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request)
  const { pathname, search, searchParams } = request.nextUrl
  const signedIn = Boolean(claims)

  if (
    !signedIn &&
    matchesRoute(pathname, PROTECTED_ROUTES) &&
    !matchesRoute(pathname, SELF_AUTHENTICATED_ROUTES)
  ) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.search = ""
    url.searchParams.set("next", pathname + search)
    return redirectWithSession(url, response)
  }

  if (signedIn && matchesRoute(pathname, GUEST_ONLY_ROUTES)) {
    const destination = signedInDestination(searchParams.get("next"))
    return redirectWithSession(new URL(destination, request.url), response)
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Run on everything except:
     * - _next/static, _next/image (build output, image optimizer)
     * - favicon.ico, icon.png, robots.txt, sitemap.xml, llms*.txt,
     *   manifest.webmanifest, OG/Twitter images (public metadata files)
     * - api/webhooks (Stripe: signature-verified, no user session)
     * - any file with a static asset extension (public/ images, fonts…)
     */
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|robots\\.txt|sitemap\\.xml|llms\\.txt|llms-full\\.txt|manifest\\.webmanifest|api/webhooks/|(?:.*/)?opengraph-image|(?:.*/)?twitter-image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?)$).*)",
  ],
}
