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
  createdAt: string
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
}
