"use server"

import { cookies } from "next/headers"

import { getCurrentUser } from "@/lib/auth/dal"
import { createClient } from "@/lib/supabase/server"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type SaveResult = { ok: true } | { ok: false; error: string }

/**
 * Save or unsave an API for the current user. Idempotent: saving twice or
 * unsaving something not saved both succeed. The popularity count is kept in
 * sync by a database trigger.
 */
export async function setApiSaved(
  apiId: string,
  saved: boolean
): Promise<SaveResult> {
  if (!UUID_PATTERN.test(apiId)) return { ok: false, error: "Invalid API." }

  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Log in to save APIs." }

  const supabase = createClient(await cookies())

  if (saved) {
    const { error } = await supabase
      .from("saved_apis")
      .insert({ api_id: apiId })
    // 23505 = already saved; treat as success.
    if (error && error.code !== "23505") {
      return { ok: false, error: "Couldn't save this API. Try again." }
    }
  } else {
    const { error } = await supabase
      .from("saved_apis")
      .delete()
      .eq("api_id", apiId)
      .eq("user_id", user.id)
    if (error) {
      return { ok: false, error: "Couldn't remove this API. Try again." }
    }
  }

  return { ok: true }
}
