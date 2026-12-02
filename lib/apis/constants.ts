/**
 * Allowed values for the `apis` table. The SQL migration enforces the same
 * sets with CHECK constraints; keep both in sync.
 */

export const CATEGORIES = [
  "AI & ML",
  "Payments",
  "Finance",
  "Maps & Geo",
  "Cloud & DevTools",
  "Communication",
  "Media",
  "Social",
  "Weather & Science",
  "Security & Auth",
  "Data & Search",
  "Productivity",
  "Gaming",
] as const

export const PROTOCOLS = ["REST", "GraphQL", "WebSocket", "gRPC"] as const

export const AUTH_TYPES = ["API Key", "OAuth2", "Bearer", "None"] as const

export const PRICING = ["Free", "Freemium", "Paid"] as const

/** Every language that may appear in `apis.languages`. */
export const LANGUAGES = [
  "Python",
  "TypeScript",
  "Go",
  "Java",
  "Rust",
  "C++",
  "C#",
  "Kotlin",
  "Swift",
  "Ruby",
  "PHP",
] as const

/** Languages offered as filters on /explore (label → stored value). */
export const LANGUAGE_FILTERS = [
  { label: "Python", value: "Python" },
  { label: "JS/TS", value: "TypeScript" },
  { label: "C++", value: "C++" },
  { label: "Java", value: "Java" },
  { label: "Go", value: "Go" },
  { label: "Rust", value: "Rust" },
] as const

/** Sort modes for /explore (segmented control). */
export const SORTS = ["all", "popular", "recent", "free"] as const

/** APIs added within this many days get a "New" badge on /explore. */
export const NEW_API_DAYS = 14

export type Category = (typeof CATEGORIES)[number]
export type Protocol = (typeof PROTOCOLS)[number]
export type AuthType = (typeof AUTH_TYPES)[number]
export type Pricing = (typeof PRICING)[number]
export type Language = (typeof LANGUAGES)[number]
export type Sort = (typeof SORTS)[number]

/** Size of the real catalog, for marketing copy (lib/apis/seed-data*.ts). */
export const CATALOG_SIZE_LABEL = "250+"
