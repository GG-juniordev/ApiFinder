import type { Budget } from "@/lib/ai/context"
import type {
  AuthType,
  Category,
  Language,
  Pricing,
  Protocol,
} from "@/lib/apis/constants"

/** Row of `public.profiles`; every field optional (no row = defaults). */
export type Profile = {
  displayName: string | null
  username: string | null
  avatarUrl: string | null
  defaultLanguage: Language | null
  defaultPackageManager: string | null
  defaultBudget: Budget | null
}

export const EMPTY_PROFILE: Profile = {
  displayName: null,
  username: null,
  avatarUrl: null,
  defaultLanguage: null,
  defaultPackageManager: null,
  defaultBudget: null,
}

export type SubmissionStatus = "pending" | "approved" | "rejected"

export type Submission = {
  id: string
  name: string
  tagline: string | null
  description: string | null
  apiKeyUrl: string | null
  docsUrl: string
  websiteUrl: string | null
  logoUrl: string | null
  category: Category | null
  protocol: Protocol | null
  authType: AuthType | null
  pricing: Pricing | null
  languages: Language[]
  wantsFeatured: boolean
  status: SubmissionStatus
  createdAt: string
  /** The reviewer's message to the submitter (rejections). */
  reviewMessage: string | null
}

export type RecentChat = {
  id: string
  title: string
  language: Language | null
  budget: Budget | null
  packageManager: string | null
  /** APIs in the chat's Project Stack. */
  stackCount: number
  /** A coding-agent setup prompt was generated. */
  hasAgentPrompt: boolean
  updatedAt: string
}
