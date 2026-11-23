import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

/**
 * Refreshes the Supabase session on every matched request (called from the
 * root `proxy.ts`). This is the ONLY place tokens are refreshed: refresh
 * tokens are single-use, so refreshing elsewhere too can sign users out.
 *
 * Always return (or copy cookies/headers from) the `response` this returns;
 * it carries the refreshed auth cookies.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          // Make refreshed tokens visible to Server Components in this request…
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          // …and persist them in the browser.
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
          // Responses that set auth cookies must not be cached by CDNs.
          Object.entries(headers ?? {}).forEach(([key, value]) =>
            response.headers.set(key, value)
          )
        },
      },
    }
  )

  // Do not run code between createServerClient and getClaims(): getClaims
  // validates the JWT and triggers the refresh that writes the cookies above.
  const { data } = await supabase.auth.getClaims()

  return { response, claims: data?.claims ?? null }
}

/**
 * Redirect while keeping the refreshed session cookies and no-cache headers
 * from `updateSession`; a bare redirect would drop them and sign the user out.
 */
export function redirectWithSession(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url)
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header)
    if (value) redirect.headers.set(header, value)
  }
  return redirect
}
