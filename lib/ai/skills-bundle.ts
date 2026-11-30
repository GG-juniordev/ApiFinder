import {
  mcpConfigFile,
  mcpEnvVars,
  skillsInstallCommand,
  toolingEntries,
  type CodingAgent,
  type McpServer,
  type SkillRepo,
} from "@/lib/apis/agent-tooling-config"

/**
 * The "Agent Skills" bundle: files a developer drops into their repo root so
 * Claude Code, Cursor and Windsurf know how to use every API in their stack.
 *
 * Pure and client-safe. The server (app/api/ai/export-skills) collects the
 * facts and the AI enrichment into `BundleApi[]`; the browser renders files
 * from them per target agent, previews them and zips them. Facts (install
 * commands, docs and key URLs, MCP servers) only ever come from our data;
 * the model contributes descriptions, env var names, setup steps, patterns
 * and pitfalls.
 */

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export const TARGET_AGENTS = ["all", "claude-code", "cursor", "windsurf"] as const
export type TargetAgent = (typeof TARGET_AGENTS)[number]
export type AgentId = Exclude<TargetAgent, "all">

export const TARGET_AGENT_LABELS: Record<TargetAgent, string> = {
  all: "All Agents",
  "claude-code": "Claude Code",
  cursor: "Cursor",
  windsurf: "Windsurf",
}

/** Where each agent reads its MCP config inside the bundle. */
export const MCP_FILES: Record<AgentId, { path: string; agent: CodingAgent }> = {
  "claude-code": { path: ".mcp.json", agent: "claude" },
  cursor: { path: ".cursor/mcp.json", agent: "cursor" },
  // Windsurf only reads a global config; the README says where to merge it.
  windsurf: { path: ".windsurf/mcp_config.json", agent: "windsurf" },
}

export type BundleFileKind = "skill" | "rule" | "mcp" | "env" | "readme"

export type BundleFile = {
  path: string
  content: string
  agent: AgentId | "shared"
  kind: BundleFileKind
  /** Explorer plan: the file exists for this stack but needs Pro. */
  locked?: boolean
}

export type BundleEnvVar = { name: string; description: string; secret: boolean }
export type BundlePattern = { title: string; language: string; code: string }

/** One API in the bundle: verified facts plus the AI's guidance. */
export type BundleApi = {
  /** Unique kebab-case id: folder / file name and MCP server key. */
  slug: string
  name: string
  source: "catalog" | "web"
  catalogSlug: string | null
  logoUrl: string | null
  domain: string | null
  docsUrl: string
  apiKeyUrl: string | null
  authType: string | null
  /** Install command for the chosen language + package manager, if known. */
  install: string | null
  /** Why the AI picked it (empty-stack auto-pick only). */
  reason: string | null
  description: string
  envVars: BundleEnvVar[]
  setup: string[]
  patterns: BundlePattern[]
  pitfalls: string[]
  /** Official MCP servers (empty on Explorer or when none exist). */
  mcp: McpServer[]
  /** Official Agent Skills repos (empty on Explorer or when none exist). */
  skillRepos: SkillRepo[]
}

export type BundleMeta = {
  language: string | null
  languageLabel: string | null
  packageManager: string | null
  /** Explorer plan: how many APIs have official MCP servers we didn't include. */
  lockedMcp: number
  generatedAt: string
}

// -----------------------------------------------------------------------------
// Small helpers
// -----------------------------------------------------------------------------

/** kebab-case, [a-z0-9-], at most 64 chars (Claude Code skill name rules). */
export function slugify(value: string) {
  const slug = value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56)
    .replace(/-+$/, "")
  return slug || "api"
}

/** Unique slugs for a list of names, in order (`stripe`, `stripe-2`…). */
export function uniqueSlugs(names: string[]) {
  const used = new Set<string>()
  return names.map((name) => {
    const base = slugify(name)
    let slug = base
    for (let i = 2; used.has(slug); i++) slug = `${base}-${i}`
    used.add(slug)
    return slug
  })
}

/** A Markdown code fence that can't be closed by backticks in the code. */
function fence(code: string, language = "") {
  const longest = Math.max(0, ...(code.match(/`+/g) ?? []).map((m) => m.length))
  const ticks = "`".repeat(Math.max(3, longest + 1))
  return `${ticks}${language}\n${code.replace(/\s+$/, "")}\n${ticks}`
}

/** One line, safe for front matter values. */
function oneLine(text: string, max = 1000) {
  const line = text.replace(/\s+/g, " ").trim()
  return line.length > max ? `${line.slice(0, max - 1)}…` : line
}

/** JSON strings are valid YAML double-quoted scalars. */
const yamlString = (text: string, max?: number) => JSON.stringify(oneLine(text, max))

const FENCE_LANG: Record<string, string> = {
  TypeScript: "ts",
  Python: "python",
  Go: "go",
  Rust: "rust",
  Java: "java",
  Kotlin: "kotlin",
  "C#": "csharp",
  "C++": "cpp",
  Ruby: "ruby",
  PHP: "php",
  Swift: "swift",
  Dart: "dart",
  Elixir: "elixir",
}

const fenceLang = (language: string | null | undefined) =>
  language ? (FENCE_LANG[language] ?? language.toLowerCase().replace(/[^a-z0-9+#-]/g, "")) : ""

function skillDescription(api: BundleApi) {
  const what = api.description.trim() || `${api.name} API integration for this project.`
  return `${what} Use when writing, debugging or reviewing code that integrates ${api.name} in this project.`
}

/** Every env var for an API: its own plus those its MCP servers read. */
function apiEnvVars(api: BundleApi) {
  const vars = new Map<string, BundleEnvVar>()
  for (const v of api.envVars) vars.set(v.name, v)
  for (const v of mcpEnvVars(toolingEntries([{ slug: api.slug, name: api.name, mcp: api.mcp }]))) {
    if (!vars.has(v.name)) {
      vars.set(v.name, {
        name: v.name,
        description: v.description ?? `Read by the ${api.name} MCP server`,
        secret: v.secret,
      })
    }
  }
  return [...vars.values()]
}

// -----------------------------------------------------------------------------
// Shared Markdown body (skills and rules)
// -----------------------------------------------------------------------------

function apiBody(api: BundleApi, meta: BundleMeta, options: { compact: boolean }) {
  const lines: string[] = [`# ${api.name}`, "", api.description.trim() || `How this project integrates ${api.name}.`]
  if (api.reason) lines.push("", `Picked for this project: ${api.reason}`)

  lines.push("", "## Install")
  if (api.install) {
    lines.push(fence(api.install, api.install.trim().startsWith("<") ? "xml" : "bash"))
    if (meta.packageManager) {
      lines.push(`Use ${meta.packageManager} for every dependency in this project.`)
    }
  } else {
    const sdk = meta.languageLabel ? `${meta.languageLabel} SDK` : "SDK"
    lines.push(
      `No verified ${sdk} install command is on file. Check the official docs (${api.docsUrl}) for the current package before installing; don't guess package names.`
    )
  }

  const env = apiEnvVars(api)
  lines.push("", "## Authentication & environment")
  if (api.authType) lines.push(`- Auth: ${api.authType}`)
  if (api.apiKeyUrl) lines.push(`- Get a key: ${api.apiKeyUrl}`)
  for (const v of env) {
    lines.push(`- \`${v.name}\`${v.secret ? " (secret)" : ""}: ${oneLine(v.description, 200)}`)
  }
  lines.push(
    "- Read keys from environment variables only (see `.env.example`). Never hard-code or commit secrets; keep secret keys server-side."
  )

  if (!options.compact && api.setup.length) {
    lines.push("", "## Setup", ...api.setup.map((step, i) => `${i + 1}. ${step}`))
  }

  const patterns = options.compact ? api.patterns.slice(0, 2) : api.patterns
  if (patterns.length) {
    lines.push("", "## Core integration patterns")
    for (const p of patterns) {
      lines.push("", `### ${oneLine(p.title, 100)}`, fence(p.code, fenceLang(p.language || meta.language)))
    }
  }

  if (api.pitfalls.length) {
    lines.push("", options.compact ? "## Rules" : "## Pitfalls", ...api.pitfalls.map((p) => `- ${p}`))
  }

  if (api.mcp.length) {
    const servers = api.mcp
      .map((s) => `\`${s.id}\`${s.remote ? ` (${s.remote.url})` : s.local ? ` (${s.local.identifier})` : ""}`)
      .join(", ")
    lines.push(
      "",
      "## MCP server",
      `The project's MCP config includes the official ${api.name} MCP server: ${servers}. Prefer it for looking up live account data and docs over guessing.`
    )
  }

  if (!options.compact && api.skillRepos.length) {
    lines.push(
      "",
      "## Official Agent Skills",
      ...api.skillRepos.map(
        (r) => `- \`${skillsInstallCommand(r.repo)}\`: ${r.skills.map((s) => s.name).join(", ")}`
      )
    )
  }

  lines.push(
    "",
    "## Reference",
    `- Official docs: ${api.docsUrl}`,
    "- Check the docs before using an endpoint, parameter or SDK method you aren't sure exists."
  )
  return lines.join("\n")
}

// -----------------------------------------------------------------------------
// Renderers
// -----------------------------------------------------------------------------

/** `.claude/skills/<slug>/SKILL.md` */
export function renderSkill(api: BundleApi, meta: BundleMeta) {
  return [
    "---",
    `name: ${api.slug}`,
    `description: ${yamlString(skillDescription(api), 1000)}`,
    "---",
    "",
    apiBody(api, meta, { compact: false }),
    "",
  ].join("\n")
}

/** `.cursor/rules/<slug>.mdc`: Agent Requested (description, no globs). */
export function renderCursorRule(api: BundleApi, meta: BundleMeta) {
  return [
    "---",
    // Cursor reads these values raw, so keep them plain single-line text.
    `description: ${oneLine(skillDescription(api), 400).replace(/^[\s"'>|&*!%@`#-]+/, "")}`,
    "globs:",
    "alwaysApply: false",
    "---",
    "",
    apiBody(api, meta, { compact: true }),
    "",
  ].join("\n")
}

/** Windsurf rule files are capped at 12,000 characters. */
const WINDSURF_MAX = 11_500

/** `.windsurf/rules/<slug>.md`: applied when the model decides it's relevant. */
export function renderWindsurfRule(api: BundleApi, meta: BundleMeta) {
  const head = [
    "---",
    "trigger: model_decision",
    `description: ${oneLine(skillDescription(api), 400).replace(/^[\s"'>|&*!%@`#-]+/, "")}`,
    "---",
    "",
  ].join("\n")
  let body = apiBody(api, meta, { compact: true })
  if (head.length + body.length > WINDSURF_MAX) {
    body = `${body.slice(0, WINDSURF_MAX - head.length - 80)}\n\n…trimmed. Full docs: ${api.docsUrl}`
  }
  return `${head}${body}\n`
}

/** `.env.example` for the whole stack, grouped per API with key links. */
export function renderEnvExample(apis: BundleApi[]) {
  const lines = [
    "# Environment variables for your API stack (generated by API Finder).",
    "# Copy to .env (or .env.local), fill in the values and keep that file out of git.",
  ]
  const seen = new Set<string>()
  for (const api of apis) {
    const vars = apiEnvVars(api).filter((v) => !seen.has(v.name))
    if (!vars.length) continue
    lines.push("", `# --- ${api.name} ---`)
    if (api.apiKeyUrl) lines.push(`# Get key: ${api.apiKeyUrl}`)
    lines.push(`# Docs: ${api.docsUrl}`)
    for (const v of vars) {
      seen.add(v.name)
      lines.push(`# ${oneLine(v.description, 160)}${v.secret ? " (secret)" : ""}`, `${v.name}=`)
    }
  }
  if (seen.size === 0) lines.push("", "# None of the APIs in this stack need keys.")
  return `${lines.join("\n")}\n`
}

const includes = (target: TargetAgent, agent: AgentId) => target === "all" || target === agent

/** `AGENT_SETUP_README.md`: the 3-step quickstart. */
export function renderReadme(apis: BundleApi[], meta: BundleMeta, target: TargetAgent) {
  const hasMcp = apis.some((a) => a.mcp.length)
  const repos = apis.flatMap((a) => a.skillRepos.map((r) => ({ api: a.name, ...r })))
  const stack = meta.languageLabel
    ? `${meta.languageLabel}${meta.packageManager ? ` · ${meta.packageManager}` : ""}`
    : null

  const lines = [
    "# Agent setup",
    "",
    `Agent skills and rules for ${apis.length} API${apis.length === 1 ? "" : "s"}${stack ? ` (${stack})` : ""}, generated by API Finder on ${meta.generatedAt.slice(0, 10)}.`,
    "",
    "## 1. Drop the files into your repo root",
    "",
    "Unzip at the root of your project. The folders start with a dot (`.claude`, `.cursor`, `.windsurf`), so they're hidden by default in Finder (Cmd+Shift+.) and Explorer.",
    "",
    "## 2. Add your keys",
    "",
    fence("cp .env.example .env", "bash"),
    "",
    "Fill in each value (every API's section links to where you get the key) and make sure `.env` is in your `.gitignore`.",
    "",
    "## 3. Open your agent",
    "",
  ]

  if (includes(target, "claude-code")) {
    lines.push(
      "**Claude Code**",
      "- Skills in `.claude/skills/` load automatically; run `/skills` to check they're there.",
      hasMcp
        ? "- `.mcp.json` registers the MCP servers: approve them when Claude Code asks on startup, then run `/mcp` to sign in to remote servers."
        : "- No official MCP servers for this stack yet.",
      ""
    )
  }
  if (includes(target, "cursor")) {
    lines.push(
      "**Cursor**",
      "- Rules in `.cursor/rules/` are applied when relevant to your request (Agent Requested).",
      hasMcp
        ? "- `.cursor/mcp.json` registers the MCP servers: enable them in Settings → MCP."
        : "- No official MCP servers for this stack yet.",
      ""
    )
  }
  if (includes(target, "windsurf")) {
    lines.push(
      "**Windsurf**",
      "- Rules in `.windsurf/rules/` are applied when Cascade decides they're relevant.",
      hasMcp
        ? "- Windsurf reads MCP servers from a global file: merge `.windsurf/mcp_config.json` into `~/.codeium/windsurf/mcp_config.json`, then refresh in Cascade → MCP servers."
        : "- No official MCP servers for this stack yet.",
      ""
    )
  }

  if (meta.lockedMcp > 0) {
    lines.push(
      `> ${meta.lockedMcp} API${meta.lockedMcp === 1 ? "" : "s"} in this stack publish${meta.lockedMcp === 1 ? "es" : ""} an official MCP server. Upgrade to API Finder Pro to include ready-to-use MCP configs.`,
      ""
    )
  }

  lines.push("## APIs in this bundle", "", "| API | Docs | Get key |", "| --- | --- | --- |")
  for (const api of apis) {
    lines.push(
      `| ${api.name.replace(/\|/g, "\\|")} | ${api.docsUrl} | ${api.apiKeyUrl ?? "—"} |`
    )
  }

  if (repos.length) {
    lines.push(
      "",
      "## Official Agent Skills (optional)",
      "",
      "Provider-published skill packs you can install on top of these files:",
      "",
      fence(repos.map((r) => `# ${r.api}\n${skillsInstallCommand(r.repo)}`).join("\n"), "bash")
    )
  }

  lines.push(
    "",
    "---",
    "",
    "Install commands, docs links, key links and MCP servers come from API Finder's verified data. Usage patterns are AI-written: review them against the official docs."
  )
  return `${lines.join("\n")}\n`
}

// -----------------------------------------------------------------------------
// Bundle
// -----------------------------------------------------------------------------

/** Every file for the target agent(s), in display order. */
export function buildBundle(apis: BundleApi[], meta: BundleMeta, target: TargetAgent): BundleFile[] {
  const files: BundleFile[] = []

  if (includes(target, "claude-code")) {
    for (const api of apis) {
      files.push({
        path: `.claude/skills/${api.slug}/SKILL.md`,
        content: renderSkill(api, meta),
        agent: "claude-code",
        kind: "skill",
      })
    }
  }
  if (includes(target, "cursor")) {
    for (const api of apis) {
      files.push({
        path: `.cursor/rules/${api.slug}.mdc`,
        content: renderCursorRule(api, meta),
        agent: "cursor",
        kind: "rule",
      })
    }
  }
  if (includes(target, "windsurf")) {
    for (const api of apis) {
      files.push({
        path: `.windsurf/rules/${api.slug}.md`,
        content: renderWindsurfRule(api, meta),
        agent: "windsurf",
        kind: "rule",
      })
    }
  }

  const entries = toolingEntries(apis.map((a) => ({ slug: a.slug, name: a.name, mcp: a.mcp })))
  for (const agent of ["claude-code", "cursor", "windsurf"] as const) {
    if (!includes(target, agent)) continue
    const { path, agent: codingAgent } = MCP_FILES[agent]
    if (entries.length) {
      files.push({ path, content: `${mcpConfigFile(entries, codingAgent)}\n`, agent, kind: "mcp" })
    } else if (meta.lockedMcp > 0) {
      files.push({ path, content: "", agent, kind: "mcp", locked: true })
    }
  }

  files.push(
    { path: ".env.example", content: renderEnvExample(apis), agent: "shared", kind: "env" },
    {
      path: "AGENT_SETUP_README.md",
      content: renderReadme(apis, meta, target),
      agent: "shared",
      kind: "readme",
    }
  )
  return files
}

/** The MCP file "Copy mcp.json" copies for a target (Claude Code's for "all"). */
export function mcpFileFor(files: BundleFile[], target: TargetAgent) {
  const agent: AgentId = target === "all" ? "claude-code" : target
  return files.find((f) => f.kind === "mcp" && f.agent === agent && !f.locked) ?? null
}

/**
 * Paths shown before generation. MCP configs are tentative (they depend on
 * which APIs publish servers), and an empty stack shows placeholders.
 */
export function previewPaths(names: string[], target: TargetAgent) {
  const slugs = names.length ? uniqueSlugs(names) : ["<api>"]
  const paths: { path: string; kind: BundleFileKind; tentative: boolean }[] = []
  const tentative = names.length === 0
  if (includes(target, "claude-code")) {
    for (const s of slugs) paths.push({ path: `.claude/skills/${s}/SKILL.md`, kind: "skill", tentative })
  }
  if (includes(target, "cursor")) {
    for (const s of slugs) paths.push({ path: `.cursor/rules/${s}.mdc`, kind: "rule", tentative })
  }
  if (includes(target, "windsurf")) {
    for (const s of slugs) paths.push({ path: `.windsurf/rules/${s}.md`, kind: "rule", tentative })
  }
  for (const agent of ["claude-code", "cursor", "windsurf"] as const) {
    if (includes(target, agent)) paths.push({ path: MCP_FILES[agent].path, kind: "mcp", tentative: true })
  }
  paths.push(
    { path: ".env.example", kind: "env", tentative: false },
    { path: "AGENT_SETUP_README.md", kind: "readme", tentative: false }
  )
  return paths
}

/** POST /api/ai/export-skills response. */
export type ExportSkillsResponse = {
  apis: BundleApi[]
  meta: BundleMeta
  /** The stack was empty and the AI picked the APIs from the chat. */
  autoPicked: boolean
  /** False when the AI guidance failed and only verified facts are included. */
  enriched: boolean
  /** Files for the requested `targetAgent`. */
  files: BundleFile[]
}

export const BUNDLE_FILENAME = "apifinder-stack-skills.zip"
