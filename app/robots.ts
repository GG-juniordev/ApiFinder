import type { MetadataRoute } from "next"

import { absoluteUrl } from "@/lib/site"

/**
 * Index the marketing pages and the public catalog (/explore, /explore/<category>,
 * /api/<slug>); keep crawlers out of signed-in areas and JSON endpoints.
 *
 * Only the route handlers under /api are disallowed: /api/<slug> are the
 * public API detail pages, so never disallow "/api/" as a whole.
 *
 * Search engines and AI assistants (search, live retrieval and training
 * crawlers) are named explicitly so it's unambiguous that apiFinder wants
 * to be indexed and recommended. They share one group (one set of rules):
 * a crawler that matches a named group ignores the "*" group, so the rules
 * must be identical for all of them.
 */

const CRAWLERS = [
  "*",
  // Search engines
  "Googlebot",
  "Bingbot",
  "DuckDuckBot",
  "Applebot",
  // OpenAI (ChatGPT search, user-triggered fetches, training)
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  // Anthropic (Claude search, user-triggered fetches, training)
  "Claude-SearchBot",
  "Claude-User",
  "ClaudeBot",
  // Perplexity
  "PerplexityBot",
  "Perplexity-User",
  // Google Gemini / Apple Intelligence training controls, Common Crawl
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
]

const DISALLOW = [
  "/admin",
  "/ai",
  "/dashboard",
  "/saved",
  "/settings",
  "/team",
  "/profile",
  "/account",
  "/checkout",
  "/submit",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth/",
  "/api/chat",
  "/api/agent-prompt",
  "/api/ai/",
  "/api/webhooks/",
  "/explore?*saved=",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: CRAWLERS, allow: "/", disallow: DISALLOW },
    sitemap: absoluteUrl("/sitemap.xml"),
  }
}
