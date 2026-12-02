import { cache } from "react"
import { cookies } from "next/headers"

import type {
  Api,
  ApiDetails,
  ApiSdk,
  ApiSearchItem,
  ExploreFilters,
} from "@/lib/apis/types"
import { NEW_API_DAYS } from "@/lib/apis/constants"
import { installsFor, sdkFromLegacy } from "@/lib/apis/install-commands"
import { createClient } from "@/lib/supabase/server"

/**
 * Server-side reads for the API directory. Every query goes through the
 * user's Supabase client, so RLS applies (APIs are public; saved_apis rows
 * are only ever the current user's).
 */

/** Columns that exist since the first migration. */
export const BASE_API_COLUMNS =
  "id, slug, name, tagline, description, logo_url, category, protocol, auth_type, pricing, languages, popularity_score, docs_url, is_featured, created_at"
/** Plus the "Get API key" link (migration 20261124000600_api_key_urls.sql). */
export const API_COLUMNS = `${BASE_API_COLUMNS}, api_key_url`

/** Postgres "undefined column": a migration hasn't been applied yet. */
const MISSING_COLUMN = "42703"

/** Set once the admin migration (is_sponsored) turns out to be missing. */
let noSponsoredColumn = false

/**
 * Run a query with the full API columns, retrying without `is_sponsored`
 * (admin migration) and then `api_key_url` when those migrations aren't
 * applied yet, so the directory keeps working.
 */
export async function withApiColumns<
  R extends { error: { code?: string } | null },
>(run: (columns: string) => PromiseLike<R>, extra = ""): Promise<R> {
  if (!noSponsoredColumn) {
    const result = await run(`${API_COLUMNS}, is_sponsored${extra}`)
    if (result.error?.code !== MISSING_COLUMN) return result
    noSponsoredColumn = true
  }
  const result = await run(`${API_COLUMNS}${extra}`)
  if (result.error?.code !== MISSING_COLUMN) return result
  return run(`${BASE_API_COLUMNS}${extra}`)
}

export type ApiRow = {
  id: string
  slug: string
  name: string
  tagline: string
  description: string
  logo_url: string | null
  category: Api["category"]
  protocol: Api["protocol"]
  auth_type: Api["authType"]
  pricing: Api["pricing"]
  languages: Api["languages"]
  popularity_score: number
  docs_url: string
  is_featured: boolean
  created_at: string
  api_key_url?: string | null
  is_sponsored?: boolean
}

export function toApi(row: ApiRow): Api {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    logoUrl: row.logo_url,
    category: row.category,
    protocol: row.protocol,
    authType: row.auth_type,
    pricing: row.pricing,
    languages: row.languages ?? [],
    popularityScore: row.popularity_score,
    docsUrl: row.docs_url,
    isFeatured: row.is_featured,
    isSponsored: Boolean(row.is_sponsored),
    createdAt: row.created_at,
    apiKeyUrl: row.api_key_url ?? null,
  }
}

export class DirectoryUnavailableError extends Error {
  constructor(cause: string) {
    super(`The API directory could not be loaded: ${cause}`)
    this.name = "DirectoryUnavailableError"
  }
}

/** Cards per page on /explore (divides evenly into 1, 2, 3 and 5 columns). */
export const EXPLORE_PAGE_SIZE = 30

/** The filter-builder methods applyFilters uses (each returns the builder). */
type Filterable = {
  eq(column: string, value: unknown): Filterable
  contains(column: string, value: unknown): Filterable
  or(filters: string): Filterable
}

/**
 * The narrowing /explore filters (everything but ordering and "saved").
 * Loosely typed inside (Supabase's builder types are too deep to constrain
 * generically); callers keep their exact builder type.
 */
function applyFilters<Q>(builder: Q, filters: ExploreFilters): Q {
  let query = builder as unknown as Filterable
  if (filters.category) query = query.eq("category", filters.category)
  if (filters.language) query = query.contains("languages", [filters.language])
  if (filters.protocol) query = query.eq("protocol", filters.protocol)
  if (filters.pricing) query = query.eq("pricing", filters.pricing)
  if (filters.sort === "free") query = query.eq("pricing", "Free")
  // `q` is sanitized by parseExploreFilters (no commas, parens or wildcards).
  if (filters.q) {
    // Every word must match somewhere ("stripe billing", "email api"):
    // separate .or() groups are ANDed by PostgREST.
    for (const word of filters.q.split(" ").filter(Boolean).slice(0, 6)) {
      query = query.or(
        `name.ilike.*${word}*,tagline.ilike.*${word}*,description.ilike.*${word}*,category.ilike.*${word}*`
      )
    }
  }
  return query as unknown as Q
}

/** ISO timestamp NEW_API_DAYS ago: APIs created after it count as "New". */
export function newApiCutoff(now = Date.now()) {
  return new Date(now - NEW_API_DAYS * 24 * 60 * 60 * 1000).toISOString()
}

/**
 * How many APIs matching the filters were added since `since` (ISO), for the
 * "N new" shortcut on /explore. HEAD request: no rows transferred.
 */
export async function getNewApiCount(
  filters: ExploreFilters,
  since: string
): Promise<number> {
  const supabase = createClient(await cookies())
  const { count, error } = await applyFilters(
    supabase.from("apis").select("id", { count: "exact", head: true }),
    filters
  ).gte("created_at", since)
  return error ? 0 : (count ?? 0)
}

/**
 * One page of APIs matching the /explore filters. Ordering always ends with
 * `slug` so pages are stable: no API is skipped or repeated between pages.
 * `total` is only computed for the first page (it doesn't change while
 * scrolling the same filter set).
 */
export async function getApiPage(
  filters: ExploreFilters,
  offset = 0,
  limit = EXPLORE_PAGE_SIZE
): Promise<{ items: Api[]; total: number | null }> {
  const supabase = createClient(await cookies())

  const build = (columns: string) => {
    let query = applyFilters(
      supabase
        .from("apis")
        .select(columns, offset === 0 ? { count: "exact" } : undefined),
      filters
    )

    switch (filters.sort) {
      case "recent":
        query = query.order("created_at", { ascending: false })
        break
      case "popular":
      case "free":
        query = query.order("popularity_score", { ascending: false })
        break
      default:
        query = query
          .order("is_featured", { ascending: false })
          .order("popularity_score", { ascending: false })
    }

    return query
      .order("slug", { ascending: true })
      .range(offset, offset + limit - 1)
  }

  // `!inner` join turns saved_apis into a filter; RLS limits it to the user.
  const { data, error, count } = await withApiColumns(
    build,
    filters.saved ? ", saved_apis!inner(user_id)" : ""
  )
  if (error) throw new DirectoryUnavailableError(error.message)
  return { items: (data as unknown as ApiRow[]).map(toApi), total: count }
}

/** Total number of APIs (HEAD request: no rows transferred). */
export const getApiCount = cache(async (): Promise<number> => {
  const supabase = createClient(await cookies())
  const { count } = await supabase
    .from("apis")
    .select("id", { count: "exact", head: true })
  return count ?? 0
})

/** API count per category, for the filter pills (one narrow column). */
export const getCategoryCounts = cache(
  async (): Promise<Record<string, number>> => {
    const supabase = createClient(await cookies())
    const { data } = await supabase.from("apis").select("category")
    const counts: Record<string, number> = {}
    for (const row of (data ?? []) as { category: string }[]) {
      counts[row.category] = (counts[row.category] ?? 0) + 1
    }
    return counts
  }
)

/** All APIs in the lightweight shape the ⌘K palette needs. */
export const getSearchIndex = cache(async (): Promise<ApiSearchItem[]> => {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase
    .from("apis")
    .select(
      "slug, name, tagline, category, protocol, pricing, languages, logo_url"
    )
    .order("popularity_score", { ascending: false })

  if (error) return []
  return (data as unknown as ApiRow[]).map((row) => ({
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    category: row.category,
    protocol: row.protocol,
    pricing: row.pricing,
    languages: row.languages ?? [],
    logoUrl: row.logo_url,
  }))
})

const DETAIL_EXTRA =
  ", website_url, base_url, github_url, status_url, curl_example, sdks"

type ApiDetailsRow = ApiRow & {
  website_url: string | null
  base_url: string | null
  github_url: string | null
  status_url: string | null
  curl_example: string | null
  sdks: unknown
}

const SDK_KINDS = new Set(["official", "community", "compatible", "http"])
const INSTALL_KINDS = new Set(["shell", "manifest", "note"])

/**
 * Validate `apis.sdks` (jsonb) into `ApiSdk[]`. Entries stored in the older
 * `{ language, install, community }` shape are upgraded on the fly; anything
 * malformed is dropped rather than breaking the page.
 */
export function toSdks(raw: unknown): ApiSdk[] {
  if (!Array.isArray(raw)) return []
  const sdks: ApiSdk[] = []
  for (const item of raw as Record<string, unknown>[]) {
    if (!item || typeof item.language !== "string") continue
    if (typeof item.install === "string" && !Array.isArray(item.installs)) {
      sdks.push(sdkFromLegacy(item.language, item.install, !!item.community))
      continue
    }
    if (typeof item.package !== "string") continue
    const installs = Array.isArray(item.installs)
      ? (item.installs as ApiSdk["installs"]).filter(
          (install) =>
            install &&
            typeof install.manager === "string" &&
            typeof install.command === "string" &&
            INSTALL_KINDS.has(install.kind)
        )
      : installsFor(item.language, item.package)
    if (installs.length === 0) continue
    sdks.push({
      language: item.language,
      package: item.package,
      kind: SDK_KINDS.has(item.kind as string)
        ? (item.kind as ApiSdk["kind"])
        : "official",
      ...(typeof item.label === "string" ? { label: item.label } : {}),
      installs,
    })
  }
  return sdks
}

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/**
 * One API with its detail data, or `null` if the slug doesn't exist.
 * Cached per request so the page and `generateMetadata` share one query.
 */
export const getApiBySlug = cache(
  async (slug: string): Promise<ApiDetails | null> => {
    if (slug.length > 80 || !SLUG_PATTERN.test(slug)) return null
    const supabase = createClient(await cookies())
    const fetchRow = (columns: string) =>
      supabase.from("apis").select(columns).eq("slug", slug).maybeSingle()

    let { data, error } = await withApiColumns(fetchRow, DETAIL_EXTRA)
    // 42703 = undefined column: the details migration hasn't been applied
    // yet. Degrade to the base page instead of failing.
    if (error?.code === MISSING_COLUMN)
      ({ data, error } = await withApiColumns(fetchRow))
    if (error) throw new DirectoryUnavailableError(error.message)
    if (!data) return null
    const row = data as unknown as Partial<ApiDetailsRow> & ApiRow
    return {
      ...toApi(row),
      websiteUrl: row.website_url ?? null,
      baseUrl: row.base_url ?? null,
      githubUrl: row.github_url ?? null,
      statusUrl: row.status_url ?? null,
      curlExample: row.curl_example ?? null,
      sdks: toSdks(row.sdks),
    }
  }
)

/** Most popular APIs in the same category, excluding the current one. */
export async function getSimilarApis(
  api: Pick<Api, "category" | "slug">,
  limit = 4
): Promise<Api[]> {
  const supabase = createClient(await cookies())
  const { data, error } = await withApiColumns((columns) =>
    supabase
      .from("apis")
      .select(columns)
      .eq("category", api.category)
      .neq("slug", api.slug)
      .order("popularity_score", { ascending: false })
      .order("slug", { ascending: true })
      .limit(limit)
  )
  if (error) return []
  return (data as unknown as ApiRow[]).map(toApi)
}

/** IDs of APIs the current user has saved (empty when signed out). */
export const getSavedApiIds = cache(async (): Promise<Set<string>> => {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase.from("saved_apis").select("api_id")
  if (error || !data) return new Set()
  return new Set(data.map((row: { api_id: string }) => row.api_id))
})

/**
 * Auth facts for the Agent Skills bundle: how each catalog API authenticates
 * and where to get a key. Missing slugs are simply absent from the map.
 */
export async function getApiKeyFacts(
  slugs: string[]
): Promise<
  Map<string, { authType: Api["authType"]; apiKeyUrl: string | null }>
> {
  const facts = new Map<
    string,
    { authType: Api["authType"]; apiKeyUrl: string | null }
  >()
  if (!slugs.length) return facts
  const supabase = createClient(await cookies())
  const run = (columns: string) =>
    supabase.from("apis").select(columns).in("slug", slugs)
  let { data, error } = await run("slug, auth_type, api_key_url")
  if (error?.code === MISSING_COLUMN)
    ({ data, error } = await run("slug, auth_type"))
  if (error || !data) return facts
  for (const row of data as unknown as Pick<
    ApiRow,
    "slug" | "auth_type" | "api_key_url"
  >[]) {
    facts.set(row.slug, {
      authType: row.auth_type,
      apiKeyUrl: row.api_key_url ?? null,
    })
  }
  return facts
}
