"use server"

import { cookies } from "next/headers"

import { getSavedApis } from "@/lib/account/queries"
import { filtersToSearchParams, parseExploreFilters } from "@/lib/apis/filters"
import {
  EXPLORE_PAGE_SIZE,
  getApiPage,
  getSearchIndex,
} from "@/lib/apis/queries"
import type { Api, ApiSearchItem, ExploreFilters } from "@/lib/apis/types"
import { getCurrentUser } from "@/lib/auth/dal"
import { clientIpKey, rateLimit, waitText } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type SaveResult =
  | { ok: true }
  | { ok: false; error: string; code?: "UNAUTHENTICATED" }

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
  if (!user) return { ok: false, error: "Log in to save APIs.", code: "UNAUTHENTICATED" }

  const limited = await rateLimit("saveApi", user.id)
  if (!limited.ok) {
    return {
      ok: false,
      error: `Too many changes at once. Try again in ${waitText(limited.retryAfter)}.`,
    }
  }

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

/** Hard cap on pagination depth (the directory has a few hundred APIs). */
const MAX_OFFSET = 5000

/**
 * Next page of /explore results (infinite scroll). Public, like the page;
 * only the "saved" view needs a user. The filters come from the client, so
 * they are re-validated through the same URL parser the page uses.
 */
export async function loadApiPage(
  filters: ExploreFilters,
  offset: number
): Promise<{ items: Api[] }> {
  if (filters.saved && !(await getCurrentUser())) return { items: [] }
  if (!(await rateLimit("catalog", await clientIpKey())).ok) return { items: [] }
  const safeFilters = parseExploreFilters(
    Object.fromEntries(filtersToSearchParams(filters))
  )
  const safeOffset = Math.min(
    Math.max(0, Math.trunc(Number(offset) || 0)),
    MAX_OFFSET
  )
  const { items } = await getApiPage(safeFilters, safeOffset, EXPLORE_PAGE_SIZE)
  return { items }
}

/**
 * The user's saved APIs (most recently saved first) in the palette's
 * lightweight shape. Fetched each time a saved list opens, so it's never stale.
 */
export async function loadSavedApis(): Promise<ApiSearchItem[]> {
  const user = await getCurrentUser()
  if (!user) return []
  const saved = await getSavedApis()
  return saved.map((api) => ({
    slug: api.slug,
    name: api.name,
    tagline: api.tagline,
    category: api.category,
    protocol: api.protocol,
    pricing: api.pricing,
    languages: api.languages,
    logoUrl: api.logoUrl,
  }))
}

/**
 * Full lightweight index for the ⌘K palette, fetched only when search opens.
 * Public catalog data, so visitors on /explore can search too.
 */
export async function loadSearchIndex(): Promise<ApiSearchItem[]> {
  if (!(await rateLimit("catalog", await clientIpKey())).ok) return []
  return getSearchIndex()
}
