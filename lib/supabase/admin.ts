import { createClient } from "@supabase/supabase-js"

/**
 * Service-role Supabase client: bypasses RLS. Server-only. Use it ONLY where
 * there is no user session to act as (the Stripe webhook) or after the
 * caller has been verified some other way. Never import it from a Client
 * Component: the key would be bundled.
 *
 * Accepts the new secret key (`sb_secret_…`) or the legacy service_role JWT.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY
  if (!url || !key) {
    throw new Error("SUPABASE_SECRET_KEY is not set (needed to sync Stripe billing).")
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
