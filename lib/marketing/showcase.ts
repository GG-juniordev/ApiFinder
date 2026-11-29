import type {
  Category,
  Language,
  Pricing,
  Protocol,
} from "@/lib/apis/constants"
import { seedCredentials } from "@/lib/apis/seed-credentials"

/**
 * Real catalog entries for the landing page's interactive previews. Static
 * on purpose: "/" is guest-only and must stay instant. Data mirrors
 * lib/apis/seed-data*.ts; logos are the self-hosted /logos/<slug>.png files.
 */
export type ShowcaseApi = {
  slug: string
  name: string
  tagline: string
  category: Category
  pricing: Pricing
  protocol: Protocol
  languages: Language[]
  logoUrl: string
  /** Where the provider issues API keys ("Get API Key"). */
  keyUrl: string | null
  /** npm-style package name used in the install snippets. */
  pkg: { npm?: string; pip?: string; cargo?: string }
}

function api(entry: Omit<ShowcaseApi, "logoUrl" | "keyUrl">): ShowcaseApi {
  return {
    ...entry,
    logoUrl: `/logos/${entry.slug}.png`,
    keyUrl: seedCredentials[entry.slug] ?? null,
  }
}

export const SHOWCASE_APIS: ShowcaseApi[] = [
  api({
    slug: "stripe",
    name: "Stripe",
    tagline: "Payments, subscriptions and billing",
    category: "Payments",
    pricing: "Paid",
    protocol: "REST",
    languages: ["TypeScript", "Python", "Go", "Java", "Ruby", "PHP", "C#"],
    pkg: { npm: "stripe", pip: "stripe", cargo: "async-stripe" },
  }),
  api({
    slug: "openai",
    name: "OpenAI",
    tagline: "GPT models for text, vision and agents",
    category: "AI & ML",
    pricing: "Paid",
    protocol: "REST",
    languages: ["Python", "TypeScript", "Go", "Java", "C#"],
    pkg: { npm: "openai", pip: "openai", cargo: "async-openai" },
  }),
  api({
    slug: "supabase",
    name: "Supabase",
    tagline: "Postgres, auth, storage and realtime",
    category: "Cloud & DevTools",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Python", "Swift", "Kotlin", "C#", "Go", "Rust"],
    pkg: { npm: "@supabase/supabase-js", pip: "supabase", cargo: "postgrest" },
  }),
  api({
    slug: "anthropic",
    name: "Anthropic",
    tagline: "Claude models for reasoning and coding",
    category: "AI & ML",
    pricing: "Paid",
    protocol: "REST",
    languages: ["Python", "TypeScript", "Go", "Java", "Ruby", "C#", "PHP"],
    pkg: { npm: "@anthropic-ai/sdk", pip: "anthropic" },
  }),
  api({
    slug: "github",
    name: "GitHub",
    tagline: "Repos, issues, actions and pull requests",
    category: "Cloud & DevTools",
    pricing: "Free",
    protocol: "GraphQL",
    languages: ["TypeScript", "Python", "Go", "Ruby", "C#", "Rust"],
    pkg: { npm: "octokit", pip: "PyGithub", cargo: "octocrab" },
  }),
  api({
    slug: "resend",
    name: "Resend",
    tagline: "Email API built for developers",
    category: "Communication",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Python", "Go", "Rust", "Java", "Ruby", "PHP"],
    pkg: { npm: "resend", pip: "resend", cargo: "resend-rs" },
  }),
  api({
    slug: "twilio",
    name: "Twilio",
    tagline: "Programmable SMS, voice and WhatsApp",
    category: "Communication",
    pricing: "Paid",
    protocol: "REST",
    languages: ["Python", "TypeScript", "Java", "Go", "C#", "PHP", "Ruby"],
    pkg: { npm: "twilio", pip: "twilio" },
  }),
  api({
    slug: "mapbox",
    name: "Mapbox",
    tagline: "Custom vector maps and navigation",
    category: "Maps & Geo",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Swift", "Kotlin", "C++", "Python"],
    pkg: { npm: "@mapbox/mapbox-sdk", pip: "mapbox" },
  }),
  api({
    slug: "cloudflare",
    name: "Cloudflare",
    tagline: "DNS, CDN, Workers and R2",
    category: "Cloud & DevTools",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Python", "Go", "Rust"],
    pkg: { npm: "cloudflare", pip: "cloudflare", cargo: "cloudflare" },
  }),
  api({
    slug: "clerk",
    name: "Clerk",
    tagline: "Drop-in user management and auth",
    category: "Security & Auth",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Python", "Go", "Ruby", "C#"],
    pkg: { npm: "@clerk/backend", pip: "clerk-backend-api" },
  }),
  api({
    slug: "upstash",
    name: "Upstash",
    tagline: "Serverless Redis, vector and queues",
    category: "Cloud & DevTools",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Python", "Go"],
    pkg: { npm: "@upstash/redis", pip: "upstash-redis" },
  }),
  api({
    slug: "neon",
    name: "Neon",
    tagline: "Serverless Postgres with branching",
    category: "Cloud & DevTools",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Python", "Go"],
    pkg: { npm: "@neondatabase/serverless", pip: "psycopg" },
  }),
  api({
    slug: "sentry",
    name: "Sentry",
    tagline: "Error monitoring and tracing",
    category: "Cloud & DevTools",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["Python", "TypeScript", "Go", "Java", "Rust", "C++", "C#"],
    pkg: { npm: "@sentry/node", pip: "sentry-sdk", cargo: "sentry" },
  }),
  api({
    slug: "algolia",
    name: "Algolia",
    tagline: "Instant search and discovery",
    category: "Data & Search",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Python", "Java", "Go", "Swift", "Kotlin", "C#"],
    pkg: { npm: "algoliasearch", pip: "algoliasearch" },
  }),
  api({
    slug: "posthog",
    name: "PostHog",
    tagline: "Product analytics and feature flags",
    category: "Cloud & DevTools",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Python", "Go", "Java", "Ruby", "PHP", "Rust"],
    pkg: { npm: "posthog-node", pip: "posthog" },
  }),
  api({
    slug: "vercel",
    name: "Vercel",
    tagline: "Deploy and manage frontend projects",
    category: "Cloud & DevTools",
    pricing: "Freemium",
    protocol: "REST",
    languages: ["TypeScript", "Python"],
    pkg: { npm: "@vercel/sdk" },
  }),
]

export function showcaseApi(slug: string): ShowcaseApi {
  const found = SHOWCASE_APIS.find((a) => a.slug === slug)
  if (!found) throw new Error(`Unknown showcase API: ${slug}`)
  return found
}

/** Size of the real catalog, for marketing copy (lib/apis/seed-data*.ts). */
export const CATALOG_SIZE_LABEL = "250+"
