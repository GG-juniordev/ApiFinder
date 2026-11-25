import { z } from "zod"
import type { UIMessage } from "ai"

import { BUDGETS, normalizeBudget, type ChatContext } from "@/lib/ai/context"
import { LANGUAGES, type Pricing } from "@/lib/apis/constants"
import type { PlanId } from "@/lib/pricing"

export {
  EMPTY_CONTEXT,
  sameContext,
  type Budget,
  type ChatContext,
} from "@/lib/ai/context"

/**
 * Shapes shared by the chat route, the tools and the /ai UI. Client-safe: no
 * server-only imports here.
 */

// -----------------------------------------------------------------------------
// Project context (language + package manager + budget)
// -----------------------------------------------------------------------------

export const chatContextSchema = z.object({
  language: z.enum(LANGUAGES).nullable(),
  // Older messages stored Free / Freemium / Paid: map them onto the tiers.
  budget: z.preprocess(
    (value) => (value == null ? null : (normalizeBudget(value) ?? value)),
    z.enum(BUDGETS).nullable()
  ),
  packageManager: z
    .string()
    .regex(/^[a-z0-9.+-]{1,20}$/)
    .nullable()
    .default(null),
}) satisfies z.ZodType<ChatContext, unknown>

// -----------------------------------------------------------------------------
// recommendApis tool
// -----------------------------------------------------------------------------

export const TIERS = ["free", "freemium", "paid"] as const
export type Tier = (typeof TIERS)[number]

/** Fallback card headings while a set streams in (the server sets labels). */
export const TIER_LABELS: Record<Tier, string> = {
  free: "Free Option",
  freemium: "Best Value",
  paid: "Premium",
}

const httpsUrl = z
  .string()
  .max(500)
  .regex(/^https?:\/\/\S+$/, "Must be an absolute http(s) URL")

export const recommendationOptionSchema = z.object({
  tier: z
    .enum(TIERS)
    .describe(
      "free = genuinely free (generous free tier with no card required, or open source); freemium = free tier with paid upgrades; paid = paid-only or enterprise"
    ),
  name: z.string().min(1).max(80).describe("Official product name, e.g. Stripe"),
  catalogSlug: z
    .string()
    .max(80)
    .nullable()
    .describe(
      "The slug from the API Finder catalog if this API is listed there, otherwise null"
    ),
  docsUrl: httpsUrl.describe("Official API documentation URL"),
  websiteUrl: httpsUrl.nullable().describe("Official website, if known"),
  domain: z
    .string()
    .max(100)
    .describe("Primary domain used for its logo, e.g. stripe.com"),
  simpleIconsSlug: z
    .string()
    .max(60)
    .nullable()
    .describe(
      "Slug on simpleicons.org if the brand has one (e.g. stripe, twilio), otherwise null"
    ),
  whyItFits: z
    .string()
    .max(400)
    .describe("One or two sentences on why it fits this requirement"),
  pricingSummary: z
    .string()
    .max(200)
    .describe("Short pricing breakdown, e.g. 'Free up to 1k MAU, then $0.02/MAU'"),
  estMonthlyCostUsd: z
    .number()
    .min(0)
    .max(1_000_000)
    .nullable()
    .describe(
      "Typical monthly cost in USD for an early-stage production app on this option; 0 when free; null when it is purely usage-based and can't be estimated"
    ),
  install: z
    .object({
      language: z.string().max(40),
      command: z.string().max(300),
    })
    .describe(
      "SDK install command for the user's chosen language, using their package manager exactly"
    ),
  snippet: z
    .object({
      language: z
        .string()
        .max(30)
        .describe("Code fence language, e.g. python, ts, go"),
      code: z.string().max(4000),
    })
    .describe(
      "A short (under ~15 lines), runnable starter snippet in the user's language"
    ),
})
export type RecommendationOption = z.infer<typeof recommendationOptionSchema>

export const recommendApisInputSchema = z.object({
  requirement: z
    .string()
    .min(1)
    .max(120)
    .describe("The functional requirement these options cover, e.g. 'Payments'"),
  options: z
    .array(recommendationOptionSchema)
    .min(1)
    .max(3)
    .describe(
      "Up to three options shaped by the budget rules, ordered from cheapest to most expensive"
    ),
})
export type RecommendApisInput = z.infer<typeof recommendApisInputSchema>

/** A recommendation after the server checked it against the catalog. */
export type EnrichedOption = RecommendationOption & {
  source: "catalog" | "web"
  apiId: string | null
  slug: string | null
  logoUrl: string | null
  catalogPricing: Pricing | null
  /** Card heading set by the server, e.g. "Free Option 1", "Best Value". */
  label?: string
}

export type RecommendApisOutput = {
  requirement: string
  options: EnrichedOption[]
}

// -----------------------------------------------------------------------------
// requestProjectContext tool (answered in the browser)
// -----------------------------------------------------------------------------

export const CONTEXT_FIELDS = ["language", "budget"] as const

export const requestContextInputSchema = z.object({
  question: z
    .string()
    .max(200)
    .describe("One short, friendly sentence asking for the missing details"),
  missing: z.array(z.enum(CONTEXT_FIELDS)).min(1).max(2),
})
export type RequestContextInput = z.infer<typeof requestContextInputSchema>

export const requestContextOutputSchema = chatContextSchema
export type RequestContextOutput = ChatContext

// -----------------------------------------------------------------------------
// UI message type
// -----------------------------------------------------------------------------

export type ChatMetadata = {
  /** Context the user had selected when sending (user messages). */
  context?: ChatContext
  /** Model that answered (assistant messages). */
  model?: string
  plan?: PlanId
  /** Why generation stopped (assistant messages), e.g. "content-filter". */
  finishReason?: string
}

export type ChatTools = {
  recommendApis: { input: RecommendApisInput; output: RecommendApisOutput }
  requestProjectContext: {
    input: RequestContextInput
    output: RequestContextOutput
  }
  web_search: { input: { query: string }; output: unknown }
}

export type ChatUIMessage = UIMessage<ChatMetadata, never, ChatTools>

export const chatMetadataSchema = z
  .object({
    context: chatContextSchema.optional(),
    model: z.string().max(60).optional(),
    plan: z.enum(["explorer", "pro", "team"]).optional(),
    finishReason: z.string().max(40).optional(),
  })
  .optional()
