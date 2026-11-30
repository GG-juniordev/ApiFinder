import type { MetadataRoute } from "next"

import { absoluteUrl } from "@/lib/site"

/**
 * Index the marketing pages and the public catalog (/explore, /api/<slug>);
 * keep crawlers out of signed-in areas and JSON endpoints. Only the API
 * route handlers under /api are disallowed: /api/<slug> are public pages.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/ai",
        "/dashboard",
        "/saved",
        "/settings",
        "/profile",
        "/account",
        "/checkout",
        "/submit",
        "/reset-password",
        "/auth/",
        "/api/chat",
        "/api/agent-prompt",
        "/api/ai/",
        "/api/webhooks/",
        "/explore?*saved=",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  }
}
