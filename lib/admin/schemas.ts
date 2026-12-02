import { z } from "zod"

import {
  AUTH_TYPES,
  CATEGORIES,
  LANGUAGES,
  PRICING,
  PROTOCOLS,
  type AuthType,
  type Category,
  type Language,
  type Pricing,
  type Protocol,
} from "@/lib/apis/constants"
import type { SubmissionStatus } from "@/lib/account/types"

/**
 * Types and validation for the admin console. Client-safe: the forms use the
 * schema for instant feedback, the Server Actions re-validate it.
 */

const HTTPS = /^https:\/\/[^\s/$.?#].[^\s]*$/i

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(500, "Keep URLs under 500 characters.")
  .refine((v) => v === "" || HTTPS.test(v), { message: "Enter a full https:// URL." })

const requiredHttpsUrl = z
  .string()
  .trim()
  .min(1, "This URL is required.")
  .max(500, "Keep URLs under 500 characters.")
  .refine((v) => HTTPS.test(v), { message: "Enter a full https:// URL." })

/** https:// or a self-hosted path like /logos/stripe.png. */
const logoUrl = z
  .string()
  .trim()
  .max(500, "Keep URLs under 500 characters.")
  .refine((v) => v === "" || HTTPS.test(v) || /^\/[\w\-./]+\.(png|jpe?g|webp|svg|avif)$/i.test(v), {
    message: "Use https://… or a /logos/<slug>.png path.",
  })

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const apiInputSchema = z.object({
  name: z.string().trim().min(1, "Give the API a name.").max(80, "Keep the name under 80 characters."),
  /** Empty: generated from the name. */
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(60, "Keep the slug under 60 characters.")
    .refine((v) => v === "" || SLUG_PATTERN.test(v), {
      message: "Lowercase letters, numbers and single dashes only.",
    }),
  tagline: z.string().trim().min(1, "Add a one-line tagline.").max(140, "Keep it under 140 characters."),
  description: z.string().trim().max(2000, "Keep it under 2,000 characters."),
  category: z.enum(CATEGORIES, { message: "Choose a category." }),
  protocol: z.enum(PROTOCOLS),
  authType: z.enum(AUTH_TYPES),
  pricing: z.enum(PRICING),
  languages: z.array(z.enum(LANGUAGES)).max(LANGUAGES.length),
  docsUrl: requiredHttpsUrl,
  websiteUrl: optionalHttpsUrl,
  apiKeyUrl: optionalHttpsUrl,
  logoUrl,
  isFeatured: z.boolean(),
  isSponsored: z.boolean(),
})
export type ApiInput = z.input<typeof apiInputSchema>
export type ApiField = keyof ApiInput

export const rejectSchema = z.object({
  id: z.uuid(),
  /** Shown to the submitter. */
  message: z.string().trim().max(500, "Keep the message under 500 characters."),
  /** Admins only. */
  note: z.string().trim().max(500, "Keep the note under 500 characters."),
})

/** URL-safe slug from a name ("Google Maps API" → "google-maps-api"). */
export function slugify(name: string) {
  return (
    name
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/, "") || "api"
  )
}

// -----------------------------------------------------------------------------
// Data shapes
// -----------------------------------------------------------------------------

export const ADMIN_TABS = ["overview", "submissions", "catalog"] as const
export type AdminTab = (typeof ADMIN_TABS)[number]

export type AdminApi = {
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
  docsUrl: string
  websiteUrl: string | null
  apiKeyUrl: string | null
  isFeatured: boolean
  isSponsored: boolean
  popularityScore: number
  createdAt: string
}

export type AdminSubmission = {
  id: string
  submitterEmail: string | null
  /** Submitted by a Pro or Team subscriber: reviewed first. */
  priority: boolean
  name: string
  tagline: string | null
  description: string | null
  docsUrl: string
  websiteUrl: string | null
  apiKeyUrl: string | null
  logoUrl: string | null
  category: Category | null
  protocol: Protocol | null
  authType: AuthType | null
  pricing: Pricing | null
  languages: Language[]
  wantsFeatured: boolean
  status: SubmissionStatus
  createdAt: string
  /** Internal (admins only). */
  reviewNote: string | null
  /** Shown to the submitter. */
  reviewMessage: string | null
  reviewedAt: string | null
  publishedSlug: string | null
}

export type AdminStats = {
  users: { total: number; explorer: number; pro: number; team: number }
  apis: { total: number; featured: number; sponsored: number }
  submissions: { pending: number; total: number }
  ai: { chats: number; messages: number }
}

export type AdminActivity = {
  id: string
  kind: "signup" | "submission"
  title: string
  detail: string | null
  at: string
}

export type AdminResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string; fields?: Partial<Record<ApiField, string>> }

/** Anything with (some of) an API's fields; nulls and gaps get defaults. */
type ApiInputSource = {
  name?: string | null
  slug?: string | null
  tagline?: string | null
  description?: string | null
  category?: Category | null
  protocol?: Protocol | null
  authType?: AuthType | null
  pricing?: Pricing | null
  languages?: Language[] | null
  docsUrl?: string | null
  websiteUrl?: string | null
  apiKeyUrl?: string | null
  logoUrl?: string | null
  isFeatured?: boolean
  isSponsored?: boolean
}

/** Form defaults for a new API, or prefilled from an API / submission. */
export function toApiInput(source?: ApiInputSource): ApiInput {
  return {
    name: source?.name ?? "",
    slug: source?.slug ?? "",
    tagline: source?.tagline ?? "",
    description: source?.description ?? "",
    category: (source?.category ?? "Cloud & DevTools") as Category,
    protocol: (source?.protocol ?? "REST") as Protocol,
    authType: (source?.authType ?? "API Key") as AuthType,
    pricing: (source?.pricing ?? "Freemium") as Pricing,
    languages: source?.languages ?? [],
    docsUrl: source?.docsUrl ?? "",
    websiteUrl: source?.websiteUrl ?? "",
    apiKeyUrl: source?.apiKeyUrl ?? "",
    logoUrl: source?.logoUrl ?? "",
    isFeatured: source?.isFeatured ?? false,
    isSponsored: source?.isSponsored ?? false,
  }
}
