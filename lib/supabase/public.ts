import { createClient, type SupabaseClient } from "@supabase/supabase-js"

/**
 * Cookie-less anon client for PUBLIC data (the API catalog). It carries no
 * user session, so its results are the same for everyone and safe to cache
 * across requests (`unstable_cache`). RLS still applies (anon role).
 */
let client: SupabaseClient | null = null

export function createPublicClient(): SupabaseClient {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    )
  }
  return client
}

/** Cache tag for every cached catalog read (revalidated by admin edits). */
export const CATALOG_TAG = "catalog"

/** Catalog cache lifetime in seconds (admin edits revalidate immediately). */
export const CATALOG_REVALIDATE = 3600
