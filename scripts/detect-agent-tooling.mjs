// Detects official MCP servers and Agent Skills for every API in the catalog
// and writes lib/apis/agent-tooling.generated.json (commit it after review).
//
// Only first-party tooling counts:
// - MCP servers come from the official MCP Registry
//   (registry.modelcontextprotocol.io). A server is official when its
//   namespace is the API's own domain (`com.stripe/…`: the registry verifies
//   domain ownership) or its GitHub org (`io.github.getsentry/…`: verified
//   by GitHub login). Third-party servers for the same API are ignored.
// - Agent Skills come from the provider's GitHub org: repositories with
//   "skill" in the name that contain SKILL.md files with the `name` and
//   `description` front matter the Agent Skills spec requires.
//
// Usage:
//   pnpm tooling:detect               # all APIs
//   pnpm tooling:detect --only=stripe,supabase
// GitHub: uses GITHUB_TOKEN, else `gh auth token`, else anonymous (60
// requests/hour, not enough for the full catalog).
import { execSync } from "node:child_process"
import { writeFileSync } from "node:fs"
import { fileURLToPath, pathToFileURL } from "node:url"
import process from "node:process"

import { seedApis as coreApis } from "../lib/apis/seed-data.ts"
import { seedApisExtra1 } from "../lib/apis/seed-data-extra-1.ts"
import { seedApisExtra2 } from "../lib/apis/seed-data-extra-2.ts"
import { seedDetails } from "../lib/apis/seed-details.ts"

const OUT = fileURLToPath(new URL("../lib/apis/agent-tooling.generated.json", import.meta.url))
const REGISTRY = "https://registry.modelcontextprotocol.io/v0/servers"
const UA = "api-finder-tooling-detector"

/**
 * Extra GitHub orgs / domains that belong to a provider but differ from the
 * catalog's (e.g. MongoDB ships its tools from `mongodb-js`).
 */
const EXTRA_OWNERS = {
  "mongodb-atlas": { orgs: ["mongodb-js"] },
  github: { orgs: ["github"] },
  "google-gemini": { orgs: ["google-gemini", "googleapis"] },
  firebase: { orgs: ["firebase"] },
  vercel: { orgs: ["vercel", "vercel-labs"] },
  cloudflare: { orgs: ["cloudflare"] },
  anthropic: { orgs: ["anthropics"] },
  jira: { domains: ["atlassian.com"], orgs: ["atlassian"] },
  notion: { domains: ["notion.com"], orgs: ["makenotion"] },
}

/**
 * Reviewed by hand: official, but not about the catalog API (e.g. NVIDIA's
 * CUDA docs server is not NIM). Server ids or skill repos.
 */
const EXCLUDE = new Set([
  "com.nvidia.ngc.nsight.copilot.api/cuda-docs",
  "io.github.nasa/earthdata-mcp",
  "com.unity.mcp.acquire/server",
  "anthropics/k12-teacher-skills",
])

/** Words too generic to tie a server or skill to one product of a shared owner. */
const GENERIC = new Set(["google", "amazon", "aws", "microsoft", "azure", "cloud", "api", "apple", "web", "open", "data"])

const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",")
const apis = [...coreApis, ...seedApisExtra1, ...seedApisExtra2].filter(
  (api) => !only || only.includes(api.slug)
)

/* --------------------------------- helpers -------------------------------- */

function githubToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN
  try {
    return execSync("gh auth token", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim()
  } catch {
    return null
  }
}
const token = githubToken()

async function getJson(url, headers = {}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { "user-agent": UA, ...headers } })
    if (res.status === 404) return null
    if (res.status === 403 || res.status === 429) {
      const reset = Number(res.headers.get("x-ratelimit-reset") ?? 0) * 1000
      const wait = Math.min(Math.max(reset - Date.now(), 5_000), 65_000)
      console.warn(`  rate limited on ${new URL(url).host}, waiting ${Math.round(wait / 1000)}s`)
      await new Promise((r) => setTimeout(r, wait))
      continue
    }
    if (!res.ok) throw new Error(`${res.status} ${url}`)
    return res.json()
  }
  throw new Error(`gave up on ${url}`)
}

const gh = (path) =>
  getJson(`https://api.github.com${path}`, {
    accept: "application/vnd.github+json",
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  })

const apexOf = (domain) => domain.replace(/^www\./, "").split(".").slice(-2).join(".")
const reverse = (domain) => domain.replace(/^www\./, "").split(".").reverse().join(".")

function githubOrg(url) {
  const match = /github\.com\/([^/?#]+)/i.exec(url ?? "")
  return match ? match[1].toLowerCase() : null
}

// Owners shared by several catalog APIs (google.com, googleapis, aws…): their
// tooling must name the product to count for one API.
const allApis = [...coreApis, ...seedApisExtra1, ...seedApisExtra2]
const countBy = (keys) =>
  keys.filter(Boolean).reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map())
const apexCount = countBy(allApis.map((a) => a.domain && apexOf(a.domain)))
const orgCount = countBy(allApis.map((a) => githubOrg(seedDetails[a.slug]?.githubUrl)))

/**
 * Registry namespace for a domain: the apex (`com.stripe`) when only this
 * API lives there, otherwise the product's own subdomain
 * (`com.google.firebase`), so Firebase doesn't inherit every Google server.
 */
function namespaceFor(domain) {
  const apex = apexOf(domain)
  return apexCount.get(apex) > 1 ? reverse(domain) : reverse(apex)
}

function productTokens(api) {
  const parts = api.slug.split("-").filter((t) => t.length > 1 && !GENERIC.has(t))
  // "hugging-face" also matches "huggingface".
  return parts.length > 1 ? [...parts, parts.join("")] : parts
}

const mentions = (text, tokens) => tokens.some((t) => text.toLowerCase().includes(t))

async function pool(items, size, fn) {
  const results = []
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++
        results[i] = await fn(items[i], i)
      }
    })
  )
  return results
}

/* ----------------------------------- MCP ---------------------------------- */

const VAR = /\{[a-zA-Z_]+\}/

function toServer(entry) {
  const s = entry.server
  // Prefer Streamable HTTP over SSE; skip remotes that need per-user URL tokens.
  const remotes = (s.remotes ?? []).filter((r) => !VAR.test(r.url))
  const remote =
    remotes.find((r) => r.type === "streamable-http") ?? remotes.find((r) => r.type === "sse") ?? null

  const pkg =
    ["npm", "pypi", "oci"]
      .map((type) => (s.packages ?? []).find((p) => p.registryType === type && p.transport?.type === "stdio"))
      .find(Boolean) ?? null

  let local = null
  if (pkg) {
    const fixed = (args = []) =>
      args.flatMap((a) =>
        a.type === "positional" && a.value
          ? [a.value]
          : a.type === "named" && a.isRequired && a.value
            ? [a.name, a.value]
            : []
      )
    const runtime = fixed(pkg.runtimeArguments)
    local = {
      registryType: pkg.registryType,
      identifier: pkg.identifier,
      // Flags belong to the runner (npx/uvx/docker); bare words to the package.
      runtimeArgs: runtime.filter((a) => a.startsWith("-")),
      args: [...runtime.filter((a) => !a.startsWith("-")), ...fixed(pkg.packageArguments)],
      env: (pkg.environmentVariables ?? [])
        .filter((e) => e.isRequired)
        .map((e) => ({ name: e.name, secret: Boolean(e.isSecret), description: e.description ?? null })),
    }
  }

  if (!remote && !local) return null
  return {
    id: s.name,
    title: s.title ?? null,
    description: s.description ?? null,
    version: s.version ?? null,
    repository: s.repository?.url ?? null,
    remote: remote
      ? {
          type: remote.type,
          url: remote.url,
          headers: (remote.headers ?? [])
            .filter((h) => h.isRequired)
            .map((h) => ({ name: h.name, secret: Boolean(h.isSecret), description: h.description ?? null })),
        }
      : null,
    local,
  }
}

async function detectMcp(namespaces, sharedNamespaces, tokens) {
  const found = new Map()
  for (const ns of namespaces) {
    const data = await getJson(`${REGISTRY}?search=${encodeURIComponent(ns)}&version=latest&limit=100`)
    for (const entry of data?.servers ?? []) {
      const name = entry.server.name.toLowerCase()
      const official = entry._meta?.["io.modelcontextprotocol.registry/official"]
      if (official?.status && official.status !== "active") continue
      if (!(name.startsWith(`${ns}/`) || name.startsWith(`${ns}.`))) continue
      if (sharedNamespaces.has(ns) && !mentions(name, tokens)) continue
      if (EXCLUDE.has(name) || /(^|[-_/.])test([-_/.]|$)/.test(name)) continue
      const server = toServer(entry)
      if (server) found.set(server.id, server)
    }
  }
  // Remote servers first (no install), then by name; cap noisy orgs.
  return [...found.values()]
    .sort((a, b) => Number(Boolean(b.remote)) - Number(Boolean(a.remote)) || a.id.localeCompare(b.id))
    .slice(0, 4)
}

/* --------------------------------- Skills --------------------------------- */

function frontMatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (!match) return null
  const field = (key) => {
    const m = new RegExp(`^${key}:\\s*(.+)$`, "m").exec(match[1])
    return m ? m[1].trim().replace(/^["']|["']$/g, "") : null
  }
  const name = field("name")
  const description = field("description")
  return name && description ? { name, description: description.slice(0, 240) } : null
}

async function detectSkills(orgs, sharedOrgs, tokens) {
  const repos = []
  for (const org of orgs) {
    const search = await gh(
      `/search/repositories?q=${encodeURIComponent(`org:${org} skill in:name archived:false fork:false`)}&per_page=10`
    )
    // Search allows 30 requests/minute.
    await new Promise((r) => setTimeout(r, 2_100))
    for (const repo of search?.items ?? []) {
      if (repo.archived || repo.fork || repo.private || EXCLUDE.has(repo.full_name)) continue
      const tree = await gh(`/repos/${repo.full_name}/git/trees/${repo.default_branch}?recursive=1`)
      const files = (tree?.tree ?? [])
        .filter((f) => f.type === "blob" && /(^|\/)SKILL\.md$/.test(f.path))
        .slice(0, 40)
      const skills = []
      for (const file of files) {
        const res = await fetch(
          `https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/${file.path}`,
          { headers: { "user-agent": UA } }
        )
        if (!res.ok) continue
        const meta = frontMatter(await res.text())
        if (meta) skills.push(meta)
      }
      const specific =
        !sharedOrgs.has(org) ||
        mentions(repo.name, tokens) ||
        skills.some((s) => mentions(s.name, tokens))
      if (skills.length && specific) {
        repos.push({
          repo: repo.full_name,
          url: repo.html_url,
          stars: repo.stargazers_count,
          skills: skills.sort((a, b) => a.name.localeCompare(b.name)),
        })
      }
    }
  }
  // Relevance first: a repo about the product ("sentry-agent-skills", skills
  // named "supabase-…") beats an org's general-purpose skills with more stars.
  const score = (r) =>
    (mentions(r.repo.split("/")[1], tokens) ? 2 : 0) +
    r.skills.filter((s) => mentions(s.name, tokens)).length / r.skills.length
  const ranked = repos.sort((a, b) => score(b) - score(a) || b.stars - a.stars)
  const relevant = ranked.filter((r) => score(r) > 0)
  return relevant.length ? relevant.slice(0, 2) : ranked.slice(0, 1)
}

/* ---------------------------------- Main ---------------------------------- */

if (!token) console.warn("No GitHub token: skills detection may hit the 60 requests/hour limit.")
console.log(`Detecting agent tooling for ${apis.length} APIs…`)

const results = {}
await pool(apis, 4, async (api) => {
  const extra = EXTRA_OWNERS[api.slug] ?? {}
  const org = githubOrg(seedDetails[api.slug]?.githubUrl)
  const orgs = [...new Set([org, ...(extra.orgs ?? [])].filter(Boolean))]
  const domains = [api.domain, ...(extra.domains ?? [])].filter(Boolean)
  const namespaces = [...new Set([...domains.map(namespaceFor), ...orgs.map((o) => `io.github.${o}`)])]
  const sharedOrgs = new Set(orgs.filter((o) => orgCount.get(o) > 1))
  const sharedNamespaces = new Set([
    ...[...sharedOrgs].map((o) => `io.github.${o}`),
    // A shared apex used as-is (the API's domain *is* microsoft.com).
    ...domains.filter((d) => apexCount.get(apexOf(d)) > 1).map(namespaceFor),
  ])
  const tokens = productTokens(api)

  try {
    const [mcp, skills] = await Promise.all([
      detectMcp(namespaces, sharedNamespaces, tokens),
      orgs.length ? detectSkills(orgs, sharedOrgs, tokens) : [],
    ])
    if (mcp.length || skills.length) {
      results[api.slug] = { domain: api.domain ?? null, mcp, skills }
      console.log(
        `✓ ${api.slug}: ${mcp.map((m) => m.id).join(", ") || "no MCP"} | ${skills.map((s) => s.repo).join(", ") || "no skills"}`
      )
    }
  } catch (error) {
    console.error(`✗ ${api.slug}: ${error.message}`)
  }
})

const sorted = Object.fromEntries(Object.entries(results).sort(([a], [b]) => a.localeCompare(b)))
// --only refreshes those APIs and keeps the rest of the previous run.
const previous = only
  ? await import(pathToFileURL(OUT).href, { with: { type: "json" } })
      .then((m) => Object.fromEntries(Object.entries(m.default.apis).filter(([slug]) => !only.includes(slug))))
      .catch(() => ({}))
  : {}
writeFileSync(
  OUT,
  `${JSON.stringify({ generatedAt: new Date().toISOString(), apis: { ...previous, ...sorted } }, null, 2)}\n`
)
console.log(
  `\n${Object.keys(sorted).length} APIs with official tooling → lib/apis/agent-tooling.generated.json`
)
