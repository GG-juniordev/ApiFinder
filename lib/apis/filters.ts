import {
  CATEGORIES,
  LANGUAGES,
  PRICING,
  PROTOCOLS,
  SORTS,
} from "@/lib/apis/constants"
import type { ExploreFilters } from "@/lib/apis/types"

/**
 * URL <-> filter mapping for /explore. Pure functions: used by the Server
 * Component (to query) and the client filter bar (to build links), so both
 * always agree on the URL format.
 *
 *   /explore?sort=popular&category=AI%20%26%20ML&lang=Python&protocol=REST
 *           &pricing=Free&saved=1&new=1&q=payments
 */

type RawParams = Record<string, string | string[] | undefined>

function pick<T extends string>(
  allowed: readonly T[],
  value: string | string[] | undefined
): T | null {
  const v = Array.isArray(value) ? value[0] : value
  return v && (allowed as readonly string[]).includes(v) ? (v as T) : null
}

export const DEFAULT_FILTERS: ExploreFilters = {
  sort: "all",
  category: null,
  language: null,
  protocol: null,
  pricing: null,
  saved: false,
  new: false,
  q: null,
}

export const SEARCH_MAX_LENGTH = 80

/**
 * Search text safe to embed in a PostgREST `or()` filter: letters, digits,
 * spaces and `.+-#` only (commas, parentheses and wildcards are dropped),
 * collapsed and capped. Empty → null.
 */
export function sanitizeSearch(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value
  if (!raw) return null
  const q = raw
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N} .+#-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, SEARCH_MAX_LENGTH)
    .trim()
  return q || null
}

/** Parse untrusted search params; unknown values are ignored, not errors. */
export function parseExploreFilters(params: RawParams): ExploreFilters {
  return {
    sort: pick(SORTS, params.sort) ?? "all",
    category: pick(CATEGORIES, params.category),
    language: pick(LANGUAGES, params.lang),
    protocol: pick(PROTOCOLS, params.protocol),
    pricing: pick(PRICING, params.pricing),
    saved: params.saved === "1",
    new: params.new === "1",
    q: sanitizeSearch(params.q),
  }
}

export function filtersToSearchParams(filters: ExploreFilters) {
  const sp = new URLSearchParams()
  if (filters.sort !== "all") sp.set("sort", filters.sort)
  if (filters.category) sp.set("category", filters.category)
  if (filters.language) sp.set("lang", filters.language)
  if (filters.protocol) sp.set("protocol", filters.protocol)
  if (filters.pricing) sp.set("pricing", filters.pricing)
  if (filters.saved) sp.set("saved", "1")
  if (filters.new) sp.set("new", "1")
  if (filters.q) sp.set("q", filters.q)
  return sp
}

/** `/explore?…` for the current filters with `patch` applied. */
export function exploreHref(
  filters: ExploreFilters,
  patch: Partial<ExploreFilters> = {}
) {
  const qs = filtersToSearchParams({ ...filters, ...patch }).toString()
  return qs ? `/explore?${qs}` : "/explore"
}

/** Number of narrowing filters applied (sort excluded). */
export function activeFilterCount(filters: ExploreFilters) {
  return [
    filters.category,
    filters.language,
    filters.protocol,
    filters.pricing,
    filters.saved || null,
    filters.new || null,
    filters.q,
  ].filter(Boolean).length
}

/** Stable key for a filter set (used to reset Suspense boundaries). */
export function filtersKey(filters: ExploreFilters) {
  return filtersToSearchParams(filters).toString() || "all"
}
