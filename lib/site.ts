import { CATALOG_SIZE_LABEL } from "@/lib/marketing/showcase"

/**
 * Site identity for metadata, canonical URLs, the sitemap and structured
 * data. `NEXT_PUBLIC_SITE_URL` wins (also used by Stripe redirects); the
 * production domain is the fallback so canonical URLs are never localhost
 * in a build that forgot the env var.
 */

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://apifinder.app"
).replace(/\/+$/, "")

export const SITE_NAME = "API Finder"

/** Default <title> for the home page (subpages use "%s | API Finder"). */
export const SITE_TITLE = "API Finder — The API Directory for Developers & AI Coding Agents"

export const SITE_DESCRIPTION = `The API directory for developers. Compare ${CATALOG_SIZE_LABEL} REST, GraphQL and WebSocket APIs, open direct API key links, and export Cursor MCP configs and Claude Code skills.`

export const SITE_KEYWORDS = [
  "api finder",
  "API directory for developers",
  "find APIs for developers",
  "developer API directory",
  "Cursor MCP config",
  "Claude Code MCP",
  "AI API discovery",
  "API directory",
  "API key links",
  "MCP servers",
  "Claude Code skills",
  "Cursor rules",
  "AI coding agent",
]

/** Absolute URL for a site path ("/explore" → "https://apifinder.app/explore"). */
export function absoluteUrl(path = "/") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`
}

const SHARE_IMAGE_ALT =
  "API Finder: find the right APIs and build your stack with AI"

/**
 * Canonical + complete Open Graph / Twitter tags for a page. Next.js
 * replaces (doesn't merge) a parent's `openGraph` / `twitter` objects when a
 * page sets its own, so every page that sets a URL must carry the whole set,
 * share images included (app/opengraph-image.tsx, app/twitter-image.tsx).
 *
 * `title` is the page title without the " | API Finder" suffix (added here
 * for social cards; the <title> template adds it for the document).
 */
export function shareMetadata({
  path,
  title,
  description,
  ownImages = false,
}: {
  path: string
  title?: string
  description?: string
  /**
   * The route has its own opengraph-image / twitter-image files (e.g.
   * /api/[slug]): leave `images` out so Next fills them in from those files
   * (explicit images here would win over them).
   */
  ownImages?: boolean
}) {
  const shareTitle = title ? `${title} | ${SITE_NAME}` : SITE_TITLE
  const shareDescription = description ?? SITE_DESCRIPTION
  return {
    alternates: { canonical: path },
    openGraph: {
      type: "website" as const,
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title: shareTitle,
      description: shareDescription,
      ...(ownImages
        ? {}
        : {
            images: [
              {
                url: "/opengraph-image",
                width: 1200,
                height: 630,
                alt: SHARE_IMAGE_ALT,
              },
            ],
          }),
    },
    twitter: {
      card: "summary_large_image" as const,
      title: shareTitle,
      description: shareDescription,
      ...(ownImages
        ? {}
        : { images: [{ url: "/twitter-image", alt: SHARE_IMAGE_ALT }] }),
    },
  }
}
