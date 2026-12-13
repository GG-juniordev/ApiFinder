import type {
  AuthType,
  Category,
  Language,
  Pricing,
  Protocol,
  Sort,
} from "@/lib/apis/constants"

/** Row of `public.apis`, mapped to camelCase. */
export type Api = {
  id: string
  slug: string
  name: string
  tagline: string
  description: string
  logoUrl: string | null
  category: Category
  protocol: Protocol
  authType: AuthType
  pricing: Pricing
  languages: Language[]
  popularityScore: number
  docsUrl: string
  isFeatured: boolean
  /** Paid placement: always labelled "Sponsored" in the UI. */
  isSponsored?: boolean
  createdAt: string
  /** Provider page to create API keys / tokens / OAuth apps (null if public). */
  apiKeyUrl: string | null
}

/**
 * Where a library comes from:
 * - `official`: published by the API provider
 * - `community`: well-known unofficial library
 * - `compatible`: a third-party SDK the provider's API speaks (e.g. OpenAI)
 * - `http`: no SDK in this language, so a recommended HTTP client
 */
export type SdkKind = "official" | "community" | "compatible" | "http"

/** How an install line is used: run it, paste it into a file, or read it. */
export type InstallKind = "shell" | "manifest" | "note"

/** One way to install a library (one package manager / build tool). */
export type ApiInstall = {
  /** Display name: "npm", "pnpm", "Gradle (Kotlin)", "Maven"… */
  manager: string
  kind: InstallKind
  command: string
  /** Manifest the snippet belongs in, for `kind: "manifest"`. */
  file?: string
  /** Short caveat shown under the snippet. */
  hint?: string
}

export type ApiSdk = {
  language: string
  /** Package identifier in its ecosystem (npm name, Maven coords, URL…). */
  package: string
  kind: SdkKind
  /** Overrides the badge text (e.g. "OpenAI-compatible"). */
  label?: string
  installs: ApiInstall[]
}

/** Everything the /api/[slug] detail page needs. */
export type ApiDetails = Api & {
  websiteUrl: string | null
  baseUrl: string | null
  githubUrl: string | null
  statusUrl: string | null
  curlExample: string | null
  sdks: ApiSdk[]
}

/** Lightweight shape used by the ⌘K search palette (all APIs, client-side). */
export type ApiSearchItem = Pick<
  Api,
  | "slug"
  | "name"
  | "tagline"
  | "category"
  | "protocol"
  | "pricing"
  | "languages"
  | "logoUrl"
>

/** Validated /explore filters, parsed from URL search params. */
export type ExploreFilters = {
  sort: Sort
  category: Category | null
  language: Language | null
  protocol: Protocol | null
  pricing: Pricing | null
  /** Only show APIs the current user saved. */
  saved: boolean
  /** Only show APIs added in the last NEW_API_DAYS days. */
  new: boolean
  /** Free-text search over name and tagline (sanitized, see filters.ts). */
  q: string | null
}
