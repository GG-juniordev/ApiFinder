/**
 * Types and pure helpers for official MCP servers and Agent Skills: config
 * files for coding agents and the setup-prompt section. Client-safe (no
 * data); the detected data lives in lib/apis/agent-tooling.ts (server).
 */

export type ToolingVar = { name: string; secret: boolean; description: string | null }

export type McpServer = {
  id: string
  title: string | null
  description: string | null
  version: string | null
  repository: string | null
  remote: { type: string; url: string; headers: ToolingVar[] } | null
  local: {
    registryType: string
    identifier: string
    runtimeArgs: string[]
    args: string[]
    env: ToolingVar[]
  } | null
}

export type SkillRepo = {
  repo: string
  url: string
  stars: number
  skills: { name: string; description: string }[]
}

export type ApiTooling = { domain: string | null; mcp: McpServer[]; skills: SkillRepo[] }

/* -------------------------------------------------------------------------- */
/* Config for coding agents                                                    */
/* -------------------------------------------------------------------------- */

export type CodingAgent = "claude" | "cursor" | "windsurf"

export const CODING_AGENTS: { id: CodingAgent; label: string; file: string }[] = [
  { id: "claude", label: "Claude Code", file: ".mcp.json" },
  { id: "cursor", label: "Cursor", file: ".cursor/mcp.json" },
  { id: "windsurf", label: "Windsurf", file: "~/.codeium/windsurf/mcp_config.json" },
]

/** An API's MCP server as the dialog and prompt use it. */
export type ToolingEntry = { key: string; apiName: string; server: McpServer }

/**
 * Env var for a header value, prefixed with the server key so generic
 * headers don't collide across APIs: `apify` + `Authorization` →
 * `APIFY_AUTHORIZATION`, `x-api-key` → `<KEY>_API_KEY`.
 */
const envName = (key: string, header: string) => {
  const upper = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "")
  return `${upper(key)}_${upper(header).replace(/^X_/, "")}`
}

/** `${VAR}` in the syntax each agent expands from the environment. */
function envRef(agent: CodingAgent, name: string) {
  return agent === "claude" ? `\${${name}}` : `\${env:${name}}`
}

function localCommand(local: NonNullable<McpServer["local"]>) {
  switch (local.registryType) {
    case "pypi":
      return { command: "uvx", args: [...local.runtimeArgs, local.identifier, ...local.args] }
    case "oci":
      return {
        command: "docker",
        args: [
          "run",
          "-i",
          "--rm",
          ...local.env.flatMap((e) => ["-e", e.name]),
          local.identifier,
          ...local.args,
        ],
      }
    default: {
      const yes = local.runtimeArgs.includes("-y") || local.runtimeArgs.includes("--yes") ? [] : ["-y"]
      return { command: "npx", args: [...yes, ...local.runtimeArgs, local.identifier, ...local.args] }
    }
  }
}

function serverConfig(key: string, server: McpServer, agent: CodingAgent): Record<string, unknown> {
  if (server.remote) {
    const headers = Object.fromEntries(
      server.remote.headers.map((h) => [h.name, envRef(agent, envName(key, h.name))])
    )
    const withHeaders = server.remote.headers.length ? { headers } : {}
    if (agent === "claude") {
      return { type: server.remote.type === "sse" ? "sse" : "http", url: server.remote.url, ...withHeaders }
    }
    if (agent === "windsurf") return { serverUrl: server.remote.url, ...withHeaders }
    return { url: server.remote.url, ...withHeaders }
  }
  const local = server.local!
  const env = Object.fromEntries(local.env.map((e) => [e.name, envRef(agent, e.name)]))
  return { ...localCommand(local), ...(local.env.length ? { env } : {}) }
}

/** The agent's MCP config file with every detected server. */
export function mcpConfigFile(entries: ToolingEntry[], agent: CodingAgent) {
  const mcpServers = Object.fromEntries(entries.map((e) => [e.key, serverConfig(e.key, e.server, agent)]))
  return JSON.stringify({ mcpServers }, null, 2)
}

/** Env vars the MCP servers read (headers and local env). */
export function mcpEnvVars(entries: ToolingEntry[]) {
  return entries.flatMap(({ key, server }) => [
    ...(server.remote?.headers ?? []).map((h) => ({ ...h, name: envName(key, h.name) })),
    ...(server.local?.env ?? []),
  ])
}

/** Installs a skills repo for every agent that reads `.agents/skills` (skills CLI). */
export const skillsInstallCommand = (repo: string) => `npx skills add ${repo}`

/** Unique config keys: the API slug, plus the server name when an API has several. */
export function toolingEntries(apis: { slug: string; name: string; mcp: McpServer[] }[]) {
  const entries: ToolingEntry[] = []
  for (const api of apis) {
    for (const server of api.mcp) {
      const suffix = server.id.split("/").pop()!.replace(/[^a-z0-9-]+/gi, "-").toLowerCase()
      const key =
        api.mcp.length === 1 || ["mcp", "mcp-server", `${api.slug}-mcp`].includes(suffix)
          ? api.slug
          : `${api.slug}-${suffix.replace(new RegExp(`^${api.slug}-?`), "") || "mcp"}`
      entries.push({ key, apiName: api.name, server })
    }
  }
  return entries
}

/**
 * Markdown section for the coding-agent setup prompt request: exactly what
 * to configure, so the model copies it instead of inventing servers.
 */
export function toolingPromptSection(
  apis: { slug: string; name: string; mcp: McpServer[]; skills: SkillRepo[] }[]
) {
  const entries = toolingEntries(apis)
  const lines: string[] = []
  if (entries.length) {
    lines.push("Official MCP servers (from the MCP Registry; publisher verified):")
    for (const { key, apiName, server } of entries) {
      const how = server.remote
        ? `remote ${server.remote.type} at ${server.remote.url}${server.remote.headers.length ? ` (headers: ${server.remote.headers.map((h) => h.name).join(", ")})` : " (OAuth sign-in on first use)"}`
        : (() => {
            const { command, args } = localCommand(server.local!)
            const env = server.local!.env.map((e) => e.name)
            return `local: ${command} ${args.join(" ")}${env.length ? ` (env: ${env.join(", ")})` : ""}`
          })()
      lines.push(`- ${apiName} → server key "${key}": ${how}`)
    }
    lines.push("", "Claude Code `.mcp.json` for these servers:", "```json", mcpConfigFile(entries, "claude"), "```")
  }
  const repos = apis.flatMap((a) => a.skills.map((s) => ({ api: a.name, ...s })))
  if (repos.length) {
    lines.push("", "Official Agent Skills (SKILL.md packages from the provider's GitHub):")
    for (const r of repos) {
      lines.push(
        `- ${r.api}: \`${skillsInstallCommand(r.repo)}\`, skills: ${r.skills.map((s) => s.name).join(", ")}`
      )
    }
  }
  return lines.join("\n")
}
