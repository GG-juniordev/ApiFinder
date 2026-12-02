import { CATEGORIES, type Category } from "@/lib/apis/constants"

/**
 * Indexable category landing pages (/explore/<slug>): one per catalog
 * category, with its own title, intro and canonical URL. These answer the
 * "best <thing> API" queries people (and AI assistants) search for, which
 * the filterable /explore page (one canonical URL) can't rank for.
 */

export type CategoryInfo = {
  category: Category
  slug: string
  /** H1 and <title> ("Payment APIs"). */
  title: string
  /** One-paragraph intro, also the meta description. */
  intro: string
}

const INFO: Record<Category, Omit<CategoryInfo, "category" | "slug">> = {
  "AI & ML": {
    title: "AI & Machine Learning APIs",
    intro:
      "Compare LLM, embedding, speech, vision and image-generation APIs, with SDK install commands, pricing models and direct links to get an API key.",
  },
  Payments: {
    title: "Payment APIs",
    intro:
      "Compare payment processing, subscription billing and checkout APIs for web and mobile apps, with SDKs, pricing and direct API key links.",
  },
  Finance: {
    title: "Finance & Banking APIs",
    intro:
      "Market data, open banking, crypto and accounting APIs for fintech apps, with SDK install commands, pricing and where to get your API key.",
  },
  "Maps & Geo": {
    title: "Maps & Geolocation APIs",
    intro:
      "Maps, geocoding, routing, places and IP geolocation APIs, compared by pricing, protocol and SDK support, with direct API key links.",
  },
  "Cloud & DevTools": {
    title: "Cloud & Developer Tools APIs",
    intro:
      "Hosting, databases, CI/CD, monitoring, error tracking and source-control APIs for developers, with SDK install commands and API key links.",
  },
  Communication: {
    title: "Communication APIs (Email, SMS & Chat)",
    intro:
      "Transactional email, SMS, voice, push notification and chat APIs, compared by pricing and SDK support, with direct API key links.",
  },
  Media: {
    title: "Media APIs (Images, Video & Music)",
    intro:
      "Image hosting and transformation, video streaming, music and stock media APIs, with SDKs, pricing and where to get an API key.",
  },
  Social: {
    title: "Social Media APIs",
    intro:
      "APIs for social networks, communities and messaging platforms: post, read feeds and sign users in, with SDKs and API key links.",
  },
  "Weather & Science": {
    title: "Weather & Science APIs",
    intro:
      "Weather forecasts, climate, space, earth observation and research data APIs, many free, with SDK install commands and API key links.",
  },
  "Security & Auth": {
    title: "Authentication & Security APIs",
    intro:
      "Authentication, user management, fraud prevention, bot protection and security scanning APIs, with SDKs, pricing and API key links.",
  },
  "Data & Search": {
    title: "Data & Search APIs",
    intro:
      "Search, web scraping, enrichment, public datasets and vector database APIs, compared by pricing and protocol, with direct API key links.",
  },
  Productivity: {
    title: "Productivity APIs",
    intro:
      "Docs, calendars, project management, forms and workspace APIs to automate work and build integrations, with SDKs and API key links.",
  },
  Gaming: {
    title: "Gaming APIs",
    intro:
      "Game data, player stats, multiplayer and esports APIs for game developers and fan apps, with SDK install commands and API key links.",
  },
}

/** "AI & ML" → "ai-ml", "Maps & Geo" → "maps-geo". */
export function categorySlug(category: string) {
  return category
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export const CATEGORY_INFO: CategoryInfo[] = CATEGORIES.map((category) => ({
  category,
  slug: categorySlug(category),
  ...INFO[category],
}))

export function categoryBySlug(slug: string): CategoryInfo | null {
  return CATEGORY_INFO.find((c) => c.slug === slug) ?? null
}

export function categoryInfo(category: string): CategoryInfo | null {
  return CATEGORY_INFO.find((c) => c.category === category) ?? null
}

/** Landing page for a category ("/explore/payments"). */
export function categoryPath(category: string) {
  return `/explore/${categorySlug(category)}`
}
