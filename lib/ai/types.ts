import type { Budget } from "@/lib/ai/context"
import type { Tier } from "@/lib/ai/schemas"
import type { Language, Pricing } from "@/lib/apis/constants"

/** Sidebar row. */
export type ChatSessionSummary = {
  id: string
  title: string
  pinned: boolean
  seedApiSlug: string | null
  createdAt: string
  updatedAt: string
  /** The catalog API the chat was started from (for its sidebar icon). */
  seedApi?: { name: string; logoUrl: string | null } | null
}

export type ChatSession = ChatSessionSummary & {
  language: Language | null
  budget: Budget | null
  packageManager: string | null
  /** Last generated coding-agent setup prompt. */
  agentPrompt: string | null
  agentPromptAt: string | null
}

/** One API collected in a chat's Project Stack. */
export type StackItem = {
  id: string
  source: "catalog" | "web"
  apiId: string | null
  slug: string | null
  name: string
  docsUrl: string
  domain: string | null
  logoUrl: string | null
  tier: Tier
  estMonthlyCostUsd: number | null
  pricingNote: string | null
  installLanguage: string | null
  installCommand: string | null
  createdAt: string
}

/** The seeded API for /ai?api=slug (shown in the canvas header). */
export type SeedApi = {
  slug: string
  name: string
  tagline: string
  logoUrl: string | null
  pricing: Pricing
  languages: Language[]
}
