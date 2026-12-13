/**
 * Public guides under /guides/<slug>. One list feeds the pages' metadata,
 * the sitemap, llms.txt and the footer, so they never drift apart.
 */

export type Guide = {
  slug: string
  /** <title> / H1. */
  title: string
  /** Short label for links (footer, related links). */
  label: string
  description: string
  /** ISO date the guide last changed (sitemap lastmod, "Last updated"). */
  updated: string
}

export const GUIDES = [
  {
    slug: "cursor-mcp-config",
    title: "Cursor MCP Config & Claude Code Skills for Any API",
    label: "Cursor & Claude Code setup",
    description:
      "Set up an API for your coding agent: the .cursor/mcp.json and .mcp.json formats, Claude Code SKILL.md files, and how to export them for your whole stack from API Finder.",
    updated: "2026-12-13",
  },
] as const satisfies readonly Guide[]

export const guidePath = (slug: string) => `/guides/${slug}`

export function guideBySlug(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug)
}
