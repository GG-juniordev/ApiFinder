import { Redis } from "@upstash/redis"

/**
 * Shared Upstash Redis client (REST over HTTP, so it works in serverless and
 * edge functions without connection pooling). Server-only: the token grants
 * full access to the database and must never reach the browser.
 *
 * Env: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or the
 * KV_REST_API_URL / KV_REST_API_TOKEN names the Vercel Marketplace
 * integration sets.
 *
 * Returns null when Redis isn't configured (local dev without the env vars,
 * builds), so callers can degrade instead of crashing at import time.
 */

let client: Redis | null | undefined

export function getRedis(): Redis | null {
  if (client !== undefined) return client
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN
  client = url && token ? new Redis({ url, token }) : null
  return client
}
