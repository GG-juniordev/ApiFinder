import type { AdminApi } from "@/lib/admin/schemas"
import { CATEGORIES, PRICING, type Category, type Pricing } from "@/lib/apis/constants"

/**
 * Filtering and sorting for the admin Catalog tab. Pure and client-safe: the
 * console already holds the whole catalog, so nothing here hits the server.
 */

export const PLACEMENTS = [
  { value: "all", label: "All" },
  { value: "featured", label: "Featured" },
  { value: "sponsored", label: "Sponsored" },
] as const
export type Placement = (typeof PLACEMENTS)[number]["value"]

export const CATALOG_SORTS = [
  { value: "name", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "saves", label: "Most saved" },
  { value: "saves-asc", label: "Least saved" },
] as const
export type CatalogSort = (typeof CATALOG_SORTS)[number]["value"]

export type CatalogView = {
  placement: Placement
  category: Category | ""
  pricing: Pricing | ""
  sort: CatalogSort
}

export const DEFAULT_VIEW: CatalogView = { placement: "all", category: "", pricing: "", sort: "name" }

const VIEW_KEYS = Object.keys(DEFAULT_VIEW) as (keyof CatalogView)[]

/** `value` if it's one of the allowed options, else the fallback. */
function oneOf<T extends string, F extends string>(value: string | null, options: readonly T[], fallback: F): T | F {
  return options.find((o) => o === value) ?? fallback
}

/** Read the view from the URL, ignoring anything unknown. */
export function parseCatalogView(params: { get(name: string): string | null }): CatalogView {
  return {
    placement: oneOf(params.get("placement"), PLACEMENTS.map((p) => p.value), DEFAULT_VIEW.placement),
    category: oneOf(params.get("category"), CATEGORIES, ""),
    pricing: oneOf(params.get("pricing"), PRICING, ""),
    sort: oneOf(params.get("sort"), CATALOG_SORTS.map((s) => s.value), DEFAULT_VIEW.sort),
  }
}

/** Write the view to URL params, leaving defaults (and other params) out of it. */
export function writeCatalogView(params: URLSearchParams, view: CatalogView) {
  for (const key of VIEW_KEYS) {
    if (view[key] === DEFAULT_VIEW[key]) params.delete(key)
    else params.set(key, view[key])
  }
}

export function matchesPlacement(api: AdminApi, placement: Placement) {
  if (placement === "featured") return api.isFeatured
  if (placement === "sponsored") return api.isSponsored
  return true
}

/** Search, category and pricing. Placement is separate so its pills can show counts. */
export function matchesFilters(api: AdminApi, { category, pricing }: CatalogView, query: string) {
  return (
    (!category || api.category === category) &&
    (!pricing || api.pricing === pricing) &&
    (!query ||
      api.name.toLowerCase().includes(query) ||
      api.slug.includes(query) ||
      api.tagline.toLowerCase().includes(query))
  )
}

const byName = (a: AdminApi, b: AdminApi) => a.name.localeCompare(b.name, "en", { sensitivity: "base" })
const byDate = (a: AdminApi, b: AdminApi) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
const bySaves = (a: AdminApi, b: AdminApi) => a.popularityScore - b.popularityScore

/** Ties always fall back to the name, so equal rows keep a predictable order. */
const COMPARE: Record<CatalogSort, (a: AdminApi, b: AdminApi) => number> = {
  name: byName,
  "name-desc": (a, b) => byName(b, a),
  newest: (a, b) => byDate(b, a) || byName(a, b),
  oldest: (a, b) => byDate(a, b) || byName(a, b),
  saves: (a, b) => bySaves(b, a) || byName(a, b),
  "saves-asc": (a, b) => bySaves(a, b) || byName(a, b),
}

export function sortApis(apis: AdminApi[], sort: CatalogSort) {
  return [...apis].sort(COMPARE[sort])
}
