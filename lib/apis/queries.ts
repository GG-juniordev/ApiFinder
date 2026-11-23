import { cache } from "react"
import { cookies } from "next/headers"

import type { Api, ApiSearchItem, ExploreFilters } from "@/lib/apis/types"
import { createClient } from "@/lib/supabase/server"

/**
 * Server-side reads for the API directory. Every query goes through the
 * user's Supabase client, so RLS applies (APIs are public; saved_apis rows
 * are only ever the current user's).
 */

const API_COLUMNS =
  "id, slug, name, tagline, description, logo_url, category, protocol, auth_type, pricing, languages, popularity_score, docs_url, is_featured, created_at"

type ApiRow = {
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
}

function toApi(row: ApiRow): Api {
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
    createdAt: row.created_at,
  }
}

export class DirectoryUnavailableError extends Error {
  constructor(cause: string) {
    super(`The API directory could not be loaded: ${cause}`)
    this.name = "DirectoryUnavailableError"
  }
}

/** APIs matching the /explore filters, in the requested order. */
export async function getApis(filters: ExploreFilters): Promise<Api[]> {
  const supabase = createClient(await cookies())

  // `!inner` join turns saved_apis into a filter; RLS limits it to the user.
  const columns = filters.saved
    ? `${API_COLUMNS}, saved_apis!inner(user_id)`
    : API_COLUMNS
  let query = supabase.from("apis").select(columns)

  if (filters.category) query = query.eq("category", filters.category)
  if (filters.language) query = query.contains("languages", [filters.language])
  if (filters.protocol) query = query.eq("protocol", filters.protocol)
  if (filters.pricing) query = query.eq("pricing", filters.pricing)
  if (filters.sort === "free") query = query.eq("pricing", "Free")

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

  // Directory is small (hundreds of rows); cap defensively, well above its size.
  const { data, error } = await query.limit(1000)
  if (error) throw new DirectoryUnavailableError(error.message)
  return (data as unknown as ApiRow[]).map(toApi)
}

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

/** IDs of APIs the current user has saved (empty when signed out). */
export const getSavedApiIds = cache(async (): Promise<Set<string>> => {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase.from("saved_apis").select("api_id")
  if (error || !data) return new Set()
  return new Set(data.map((row: { api_id: string }) => row.api_id))
})
