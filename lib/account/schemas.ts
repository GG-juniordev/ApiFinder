import { z } from "zod"

import { BUDGETS } from "@/lib/ai/context"
import {
  AUTH_TYPES,
  CATEGORIES,
  LANGUAGES,
  PRICING,
  PROTOCOLS,
} from "@/lib/apis/constants"

/**
 * Validation shared by the account forms (client, for instant feedback) and
 * their Server Actions (authoritative). Client-safe.
 */

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(500, "Keep URLs under 500 characters.")
  .refine((v) => v === "" || /^https:\/\/[^\s/$.?#].[^\s]*$/i.test(v), {
    message: "Enter a full https:// URL.",
  })

const requiredHttpsUrl = z
  .string()
  .trim()
  .min(1, "This URL is required.")
  .max(500, "Keep URLs under 500 characters.")
  .refine((v) => /^https:\/\/[^\s/$.?#].[^\s]*$/i.test(v), {
    message: "Enter a full https:// URL.",
  })

// -----------------------------------------------------------------------------
// Profile
// -----------------------------------------------------------------------------

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(60, "Keep your name under 60 characters."),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === "" || /^[a-z0-9_]{3,24}$/.test(v), {
      message: "3–24 characters: lowercase letters, numbers and underscores.",
    }),
  avatarUrl: optionalHttpsUrl,
})
export type ProfileInput = z.input<typeof profileSchema>

export const defaultsSchema = z.object({
  language: z.enum(LANGUAGES).nullable(),
  packageManager: z
    .string()
    .regex(/^[a-z0-9.+-]{1,20}$/)
    .nullable(),
  budget: z.enum(BUDGETS).nullable(),
})
export type DefaultsInput = z.infer<typeof defaultsSchema>

// -----------------------------------------------------------------------------
// API submission
// -----------------------------------------------------------------------------

export const submissionSchema = z.object({
  name: z.string().trim().min(1, "Give the API a name.").max(80, "Keep the name under 80 characters."),
  tagline: z
    .string()
    .trim()
    .min(1, "Add a one-line tagline.")
    .max(120, "Keep the tagline under 120 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Describe the API in at least 20 characters.")
    .max(2000, "Keep the description under 2,000 characters."),
  websiteUrl: optionalHttpsUrl,
  docsUrl: requiredHttpsUrl,
  logoUrl: optionalHttpsUrl,
  /** Where developers create keys / tokens / OAuth apps. */
  apiKeyUrl: optionalHttpsUrl,
  category: z.enum(CATEGORIES, { message: "Choose a category." }),
  protocol: z.enum(PROTOCOLS),
  authType: z.enum(AUTH_TYPES),
  pricing: z.enum(PRICING),
  languages: z.array(z.enum(LANGUAGES)).max(15),
  wantsFeatured: z.boolean(),
})
export type SubmissionInput = z.input<typeof submissionSchema>
export type SubmissionField = keyof SubmissionInput

/** First error message per field, for inline form errors. */
export function fieldErrors<T extends string>(
  error: z.ZodError
): Partial<Record<T, string>> {
  const out: Partial<Record<T, string>> = {}
  for (const issue of error.issues) {
    const key = issue.path[0] as T | undefined
    if (key && !out[key]) out[key] = issue.message
  }
  return out
}
