import type { ApiTooling } from "@/lib/apis/agent-tooling-config"
import generated from "@/lib/apis/agent-tooling.generated.json"

/**
 * Official MCP servers and Agent Skills per catalog API, detected by
 * `pnpm tooling:detect` (scripts/detect-agent-tooling.mjs) from the MCP
 * Registry and the providers' GitHub orgs. Server-only: import it from
 * server code, and send clients only what they need.
 */

const DATA = generated as unknown as { generatedAt: string; apis: Record<string, ApiTooling> }

export const TOOLING_DETECTED_AT = DATA.generatedAt

const apex = (domain: string) =>
  domain.toLowerCase().replace(/^www\./, "").split(".").slice(-2).join(".")

// Apex → slug, only for apexes with a single API (google.com has many).
const BY_DOMAIN = new Map<string, string | null>()
for (const [slug, t] of Object.entries(DATA.apis)) {
  if (!t.domain) continue
  const key = apex(t.domain)
  BY_DOMAIN.set(key, BY_DOMAIN.has(key) ? null : slug)
}

/**
 * Tooling for an API: by catalog slug, else (for external APIs) by domain.
 * Domain matching uses the apex, so it only resolves owners with one API.
 */
export function toolingFor(slug: string | null, domain?: string | null) {
  if (slug && DATA.apis[slug]) return { slug, ...DATA.apis[slug] }
  const bySlug = domain ? BY_DOMAIN.get(apex(domain)) : null
  return bySlug ? { slug: bySlug, ...DATA.apis[bySlug] } : null
}

export type DetectedTooling = ApiTooling & {
  slug: string
  name: string
  logoUrl: string | null
}

/** Official tooling for a list of APIs (a Project Stack), deduped by API. */
export function detectTooling(
  items: { slug: string | null; domain: string | null; name: string; logoUrl: string | null }[]
): DetectedTooling[] {
  const seen = new Set<string>()
  const found: DetectedTooling[] = []
  for (const item of items) {
    const tooling = toolingFor(item.slug, item.domain)
    if (!tooling || seen.has(tooling.slug)) continue
    if (!tooling.mcp.length && !tooling.skills.length) continue
    seen.add(tooling.slug)
    found.push({ ...tooling, name: item.name, logoUrl: item.logoUrl })
  }
  return found
}
