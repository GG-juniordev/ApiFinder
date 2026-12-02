import { unstable_cache } from "next/cache"

import { packageManagerInfo, packageManagersFor } from "@/lib/ai/context"
import type { Language, Pricing } from "@/lib/apis/constants"
import { toSdks } from "@/lib/apis/queries"
import type { ApiDetails, ApiSdk } from "@/lib/apis/types"
import {
  CATALOG_REVALIDATE,
  CATALOG_TAG,
  createPublicClient,
} from "@/lib/supabase/public"

/**
 * The API directory as the AI sees it (also the sitemap and llms.txt).
 * `public.apis` is public read-only data, so it is read with a cookie-less
 * anon client and kept in the Next.js data cache (shared by every server
 * instance), revalidated hourly and immediately on admin edits.
 */

export type CatalogEntry = {
  id: string
  slug: string
  name: string
  tagline: string
  category: string
  pricing: Pricing
  languages: Language[]
  logoUrl: string | null
  docsUrl: string
  sdks: ApiSdk[]
  /** ISO timestamp the API was added (sitemap lastmod). */
  createdAt: string
  /** Number of saves (llms.txt ordering). */
  popularityScore: number
}

type CatalogRow = {
  id: string
  slug: string
  name: string
  tagline: string
  category: string
  pricing: Pricing
  languages: Language[] | null
  logo_url: string | null
  docs_url: string
  sdks?: unknown
  created_at: string
  popularity_score: number
}

/** Last good copy, served if a refresh fails. */
let lastGood: CatalogEntry[] = []

/**
 * Kept for callers that flush after admin edits. The shared data cache is
 * expired through the `catalog` tag (lib/admin/actions.ts refreshCatalog).
 */
export function invalidateCatalogCache() {}

/** Every catalog API, sorted by slug (stable order keeps prompts cacheable). */
export const getCatalog = unstable_cache(fetchCatalog, ["ai:catalog"], {
  tags: [CATALOG_TAG],
  revalidate: CATALOG_REVALIDATE,
})

async function fetchCatalog(): Promise<CatalogEntry[]> {
  const supabase = createPublicClient()
  const base =
    "id, slug, name, tagline, category, pricing, languages, logo_url, docs_url, created_at, popularity_score"
  const fetchRows = (columns: string) =>
    supabase.from("apis").select(columns).order("slug", { ascending: true })
  let { data, error } = await fetchRows(`${base}, sdks`)
  // 42703: details migration not applied yet, so there is no `sdks` column.
  if (error?.code === "42703") ({ data, error } = await fetchRows(base))
  if (error || !data) {
    // Don't cache a failure as an empty catalog.
    if (lastGood.length) return lastGood
    throw new Error(`Catalog unavailable: ${error?.message ?? "no data"}`)
  }

  const entries = (data as unknown as CatalogRow[]).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    category: row.category,
    pricing: row.pricing,
    languages: row.languages ?? [],
    logoUrl: row.logo_url,
    docsUrl: row.docs_url,
    sdks: toSdks(row.sdks),
    createdAt: row.created_at,
    popularityScore: row.popularity_score ?? 0,
  }))
  lastGood = entries
  return entries
}

/** Compact one-line-per-API index for the system prompt. */
export function catalogIndexText(entries: CatalogEntry[]) {
  return entries
    .map(
      (api) =>
        `${api.slug} | ${api.name} | ${api.category} | ${api.pricing} | ${api.languages.join(", ") || "-"} | ${api.tagline}`
    )
    .join("\n")
}

/** Map loose language names the model may use onto catalog languages. */
export function normalizeLanguage(value: string): string {
  const v = value.trim().toLowerCase()
  if (["ts", "js", "javascript", "typescript", "node", "node.js", "js/ts"].includes(v))
    return "TypeScript"
  if (["py", "python"].includes(v)) return "Python"
  if (["golang", "go"].includes(v)) return "Go"
  if (["cpp", "c++"].includes(v)) return "C++"
  if (["c#", "csharp", ".net"].includes(v)) return "C#"
  return value.trim().charAt(0).toUpperCase() + value.trim().slice(1)
}

/**
 * The catalog's install line for this API + language, using the chosen
 * package manager when the catalog has it (e.g. `pnpm add …`, a Maven
 * `<dependency>`), else the first shell command. Null when the catalog has
 * nothing for this language or the manager isn't covered (the model's own
 * command is kept then).
 */
export function catalogInstallCommand(
  entry: CatalogEntry,
  language: string,
  packageManager?: string | null
): string | null {
  const lang = normalizeLanguage(language)
  const sdk =
    entry.sdks.find((s) => s.language === lang && s.kind !== "http") ??
    entry.sdks.find((s) => s.language === lang)
  if (!sdk) return null
  const manager = packageManagerInfo(lang, packageManager)
  if (manager) {
    if (!manager.catalog) return null
    const match = sdk.installs.find((i) =>
      i.manager.toLowerCase().startsWith(manager.catalog!.toLowerCase())
    )
    return match?.command ?? null
  }
  return sdk.installs.find((i) => i.kind === "shell")?.command ?? null
}

/**
 * The package manager a command uses ("pnpm add x" → "pnpm"), if it's one we
 * know for the language. Lets the catalog command follow a manager the
 * developer named in chat when none is picked in the context selectors.
 */
export function packageManagerFromCommand(language: string, command: string): string | null {
  const first = command.trim().split(/\s+/)[0]?.toLowerCase()
  if (!first) return null
  return packageManagersFor(normalizeLanguage(language)).find((pm) => pm.id === first)?.id ?? null
}

/** Find a catalog API by slug, falling back to a case-insensitive name match. */
export function findCatalogEntry(
  entries: CatalogEntry[],
  slug: string | null,
  name: string
) {
  if (slug) {
    const bySlug = entries.find((e) => e.slug === slug)
    if (bySlug) return bySlug
  }
  const lower = name.trim().toLowerCase()
  return entries.find((e) => e.name.toLowerCase() === lower) ?? null
}

/**
 * Frozen description of a seeded API (/ai?api=slug), snapshotted into the
 * chat row when the chat is created.
 */
export function seedContextText(api: ApiDetails) {
  const lines = [
    `The user opened this chat from the API Finder page for ${api.name} (catalog slug: ${api.slug}).`,
    `${api.name}: ${api.tagline}. ${api.description}`,
    `Category: ${api.category}. Pricing: ${api.pricing}. Protocol: ${api.protocol}. Auth: ${api.authType}.`,
    `Docs: ${api.docsUrl}${api.baseUrl ? ` · Base URL: ${api.baseUrl}` : ""}`,
  ]
  if (api.sdks.length) {
    lines.push(
      "SDKs: " +
        api.sdks
          .map((s) => {
            const cmd = s.installs.find((i) => i.kind === "shell")?.command
            return `${s.language}: ${s.package}${cmd ? ` (${cmd})` : ""}`
          })
          .join("; ")
    )
  }
  if (api.curlExample) lines.push(`cURL example:\n${api.curlExample}`)
  return lines.join("\n")
}
