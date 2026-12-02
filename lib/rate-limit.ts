import { Ratelimit, type Duration } from "@upstash/ratelimit"
import { headers } from "next/headers"

import { getRedis } from "@/lib/redis"

/**
 * Request rate limiting (abuse, bots, cost protection), backed by Upstash
 * Redis so limits hold across every serverless instance without adding load
 * to Postgres during a traffic spike.
 *
 * Env: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN (or the KV_REST_API_*
 * names the Vercel Marketplace integration sets). Without them (local dev, a
 * misconfigured deploy) a per-instance in-memory limiter is used instead, so
 * limits still apply, just not globally. Redis errors or timeouts fail OPEN:
 * an Upstash outage must never take the site down.
 */

type Policy = { limit: number; window: Duration }

export const RATE_LIMITS = {
  /** AI chat turns: burst… */
  aiBurst: { limit: 6, window: "1 m" },
  /** …and sustained (paid plans have no other short-term cap). */
  aiHourly: { limit: 60, window: "1 h" },
  /** Agent setup prompts and Agent Skills exports (long generations). */
  aiGenerate: { limit: 3, window: "1 m" },
  /** API submissions per user. */
  submitApi: { limit: 5, window: "1 d" },
  /** Save / unsave toggles (each one updates popularity_score). */
  saveApi: { limit: 30, window: "1 m" },
  /** Sign in / sign up / password reset, per IP. */
  auth: { limit: 10, window: "1 m" },
  /** Public catalog server actions (⌘K index, infinite scroll), per IP. */
  catalog: { limit: 60, window: "1 m" },
  /** Other account writes (profile, team invites, comments…). */
  account: { limit: 30, window: "1 m" },
} as const satisfies Record<string, Policy>

export type RateLimitPolicy = keyof typeof RATE_LIMITS

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfter: number }

const limiters = new Map<RateLimitPolicy, Ratelimit>()
let warned = false

function limiterFor(policy: RateLimitPolicy): Ratelimit | null {
  const redis = getRedis()
  if (!redis) {
    if (!warned && process.env.NODE_ENV === "production") {
      warned = true
      console.error(
        "[rate-limit] UPSTASH_REDIS_REST_URL / _TOKEN not set: using per-instance in-memory limits."
      )
    }
    return null
  }
  let limiter = limiters.get(policy)
  if (!limiter) {
    const { limit, window } = RATE_LIMITS[policy]
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, window),
      prefix: `rl:${policy}`,
      // Fail open quickly if Upstash is slow; requests are allowed.
      timeout: 1000,
      // Skip Redis for identifiers already known to be blocked.
      ephemeralCache: new Map(),
      analytics: false,
    })
    limiters.set(policy, limiter)
  }
  return limiter
}

// ---------------------------------------------------------------------------
// In-memory fallback (sliding log per key, per server instance)
// ---------------------------------------------------------------------------

const memory = new Map<string, number[]>()
const MAX_MEMORY_KEYS = 10_000

function durationMs(window: Duration): number {
  const [amount, unit] = window.split(" ") as [string, string]
  const n = Number(amount)
  const unitMs: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  }
  return n * (unitMs[unit] ?? 1000)
}

function memoryLimit(policy: RateLimitPolicy, id: string): RateLimitResult {
  const { limit, window } = RATE_LIMITS[policy]
  const span = durationMs(window)
  const now = Date.now()
  const key = `${policy}:${id}`
  const hits = (memory.get(key) ?? []).filter((t) => now - t < span)
  if (hits.length >= limit) {
    memory.set(key, hits)
    return { ok: false, retryAfter: Math.ceil((hits[0] + span - now) / 1000) }
  }
  hits.push(now)
  if (memory.size >= MAX_MEMORY_KEYS && !memory.has(key)) {
    // Drop the oldest key (Map keeps insertion order).
    const oldest = memory.keys().next().value
    if (oldest) memory.delete(oldest)
  }
  memory.set(key, hits)
  return { ok: true }
}

/**
 * Count one request for `id` (a user id, or `ip:<address>`) against a policy.
 */
export async function rateLimit(
  policy: RateLimitPolicy,
  id: string
): Promise<RateLimitResult> {
  const limiter = limiterFor(policy)
  if (!limiter) return memoryLimit(policy, id)
  try {
    const { success, reset } = await limiter.limit(id)
    if (success) return { ok: true }
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
    }
  } catch (error) {
    console.error("[rate-limit] Upstash error, allowing request", error)
    return { ok: true }
  }
}

/** Check several policies for the same id; the first one that blocks wins. */
export async function rateLimitAll(
  policies: RateLimitPolicy[],
  id: string
): Promise<RateLimitResult> {
  for (const policy of policies) {
    const result = await rateLimit(policy, id)
    if (!result.ok) return result
  }
  return { ok: true }
}

/** The caller's IP as an identifier (`ip:<address>`), for signed-out limits. */
export async function clientIpKey(): Promise<string> {
  const h = await headers()
  const forwarded =
    h.get("x-vercel-forwarded-for") ??
    h.get("x-forwarded-for") ??
    h.get("x-real-ip") ??
    ""
  const ip = forwarded.split(",")[0]?.trim() || "unknown"
  return `ip:${ip}`
}

/** Human wait time for error copy ("30 seconds", "5 minutes"). */
export function waitText(seconds: number) {
  if (seconds < 90) return `${seconds} second${seconds === 1 ? "" : "s"}`
  const minutes = Math.ceil(seconds / 60)
  if (minutes < 90) return `${minutes} minutes`
  return `${Math.ceil(minutes / 60)} hours`
}

/**
 * Throttle a signed-in user's account writes (profile, chats, stacks, team,
 * billing, notifications): the `account` policy. For server actions: returns
 * the error text to show when blocked, or null when allowed.
 */
export async function limitAccount(userId: string): Promise<string | null> {
  const limited = await rateLimit("account", userId)
  if (limited.ok) return null
  return `You're doing that too often. Try again in ${waitText(limited.retryAfter)}.`
}

/** JSON 429 for route handlers, with a Retry-After header. */
export function tooManyRequests(retryAfter: number) {
  return Response.json(
    {
      error: `You're sending requests too quickly. Try again in ${waitText(retryAfter)}.`,
      code: "RATE_LIMITED",
      retryAfter,
    },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  )
}
