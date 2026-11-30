/**
 * Route access rules, enforced by the root `proxy.ts`.
 *
 * Matching is by path prefix ("/account" covers "/account/*"), except "/"
 * which only ever matches the landing page itself.
 *
 * Redirects can't loop: signed-out users are only ever sent from PROTECTED to
 * /login (guest-only), and signed-in users only from GUEST_ONLY to a
 * protected page, never to another guest-only page.
 */

/** Where users land after signing in when no `next` destination is given. */
export const AFTER_LOGIN_PATH = "/explore"

/**
 * Signed-in only. Signed-out visitors are sent to /login?next=…
 *
 * The catalog (/explore, /api/<slug>) is public and read-only, so it isn't
 * listed; route handlers under /api answer for themselves (401 JSON).
 */
export const PROTECTED_ROUTES = [
  "/ai",
  "/dashboard",
  "/saved",
  "/submit",
  "/settings",
  "/profile",
  "/checkout", // paid plan checkout (Stripe)
  "/account",
  "/reset-password",
] as const

/**
 * Route handlers that answer signed-out requests themselves (401 JSON)
 * instead of being redirected to /login, which would hand a `fetch` an HTML
 * page. Kept as a guard in case a protected prefix ever covers them again.
 */
export const SELF_AUTHENTICATED_ROUTES = [
  "/api/chat",
  "/api/agent-prompt",
  "/api/ai/export-skills",
  "/api/webhooks", // Stripe: authenticated by its signature, not a session
] as const

/** Signed-out only. Signed-in users are sent to the app (or their `next`). */
export const GUEST_ONLY_ROUTES = [
  "/", // landing page (exact match)
  "/login",
  "/signup",
  "/forgot-password",
] as const

/**
 * Open to everyone, never redirected. Listed for documentation; any path
 * not in the two lists above is shared too.
 */
export const SHARED_ROUTES = ["/pricing", "/privacy", "/terms", "/auth"] as const

export function matchesRoute(pathname: string, routes: readonly string[]) {
  return routes.some((route) =>
    route === "/"
      ? pathname === "/"
      : pathname === route || pathname.startsWith(`${route}/`)
  )
}

/**
 * Only allow same-site relative paths as post-auth destinations, so a
 * crafted `?next=https://evil.example` (or `//evil.example`) cannot turn the
 * login flow into an open redirect.
 */
export function safeRedirectPath(
  value: unknown,
  fallback: string = AFTER_LOGIN_PATH
) {
  if (typeof value !== "string") return fallback
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return fallback
  }
  return value
}

/**
 * Destination for a signed-in user who hit a guest-only page: their `next`
 * if it's safe and not itself guest-only (which would bounce again),
 * otherwise the app home.
 */
export function signedInDestination(next: string | null) {
  const target = safeRedirectPath(next)
  const targetPath = target.split(/[?#]/)[0]
  return matchesRoute(targetPath, GUEST_ONLY_ROUTES) ? AFTER_LOGIN_PATH : target
}
