"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronRight, Lock, Plug, Puzzle } from "lucide-react"

import { CopyButton } from "@/components/api-detail/copy-button"
import { ApiLogo } from "@/components/app/api-logo"
import { getStackTooling, type StackToolingResult } from "@/lib/ai/tooling-actions"
import {
  CODING_AGENTS,
  mcpConfigFile,
  mcpEnvVars,
  skillsInstallCommand,
  toolingEntries,
  type CodingAgent,
} from "@/lib/apis/agent-tooling-config"
import { checkoutPath } from "@/lib/billing/plans"
import { cn } from "@/lib/utils"

/**
 * "MCP servers & Agent Skills" in the setup-prompt dialog: the official
 * tooling detected for the Project Stack, as ready-to-paste config for the
 * developer's coding agent. Pro and Team; Explorer sees what it would find.
 */
export function AgentToolingPanel({ chatId, stackKey }: { chatId: string; stackKey: string }) {
  // Keyed by the stack, so adding or removing an API refetches.
  const [loaded, setLoaded] = useState<{ key: string; result: StackToolingResult } | null>(null)
  const [agent, setAgent] = useState<CodingAgent>("claude")
  const key = `${chatId}:${stackKey}`

  useEffect(() => {
    if (!stackKey) return
    let active = true
    getStackTooling(chatId)
      .then((result) => active && setLoaded({ key, result }))
      .catch(() => active && setLoaded({ key, result: { ok: false, error: "unavailable" } }))
    return () => {
      active = false
    }
  }, [chatId, key, stackKey])

  const result = loaded?.key === key ? loaded.result : null
  if (!stackKey) {
    return (
      <Shell>
        <p className="px-3.5 py-3 text-xs text-muted-foreground">
          Add APIs to your Project Stack to detect their official MCP servers and Agent Skills.
        </p>
      </Shell>
    )
  }
  if (!result) {
    return (
      <Shell>
        <div className="px-3.5 py-3" aria-busy="true" aria-label="Detecting agent tooling">
          <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      </Shell>
    )
  }
  if (!result.ok) return null

  if (result.locked) {
    if (result.apis === 0) return null
    return (
      <Shell>
        <div className="flex flex-wrap items-center gap-3 px-3.5 py-3">
          <Lock aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <p className="min-w-0 flex-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {result.apis} API{result.apis === 1 ? "" : "s"} in your stack
            </span>{" "}
            {result.apis === 1 ? "has" : "have"} official{" "}
            {[
              result.mcpServers && `MCP servers`,
              result.skillRepos && `Agent Skills`,
            ]
              .filter(Boolean)
              .join(" and ")}
            . Pro adds their ready-to-paste config to your setup.
          </p>
          <Link
            href={checkoutPath("pro", "monthly")}
            className="inline-flex h-7 items-center rounded-md bg-sky-500 px-2.5 text-xs font-semibold text-zinc-950 outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
          >
            Upgrade
          </Link>
        </div>
      </Shell>
    )
  }

  const apis = result.apis
  if (apis.length === 0) {
    return (
      <Shell>
        <p className="px-3.5 py-3 text-xs text-muted-foreground">
          None of the APIs in your stack publish an official MCP server or Agent Skills yet.
        </p>
      </Shell>
    )
  }

  const entries = toolingEntries(apis)
  const env = mcpEnvVars(entries)
  const repos = apis.flatMap((api) => api.skills.map((repo) => ({ api: api.name, ...repo })))
  const skillLines = repos.flatMap((r) => [
    `# ${r.api}: ${r.skills.map((s) => s.name).join(", ")}`,
    skillsInstallCommand(r.repo),
  ])
  const file = CODING_AGENTS.find((a) => a.id === agent)!.file

  return (
    <details className="group mb-3 rounded-xl border bg-card" open>
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-3.5 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-sky-500 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden="true"
          className="size-4 text-muted-foreground transition-transform group-open:rotate-90 motion-reduce:transition-none"
        />
        <span className="text-sm font-medium">MCP servers & Agent Skills</span>
        <span className="text-xs text-muted-foreground">
          {entries.length > 0 && `${entries.length} server${entries.length === 1 ? "" : "s"}`}
          {entries.length > 0 && repos.length > 0 && " · "}
          {repos.length > 0 && `${repos.length} skill pack${repos.length === 1 ? "" : "s"}`}
        </span>
      </summary>

      <div className="space-y-3 border-t px-3.5 pt-3 pb-3.5">
        <ul aria-label="Detected for your stack" className="flex flex-wrap gap-1.5">
          {apis.map((api) => (
            <li
              key={api.slug}
              className="flex h-7 items-center gap-1.5 rounded-md border bg-background pr-2 pl-1 text-xs"
            >
              <ApiLogo name={api.name} logoUrl={api.logoUrl} className="size-5 rounded" />
              {api.name}
              {api.mcp.length > 0 && (
                <span title="Official MCP server" className="text-sky-600 dark:text-sky-400">
                  <Plug aria-hidden="true" className="size-3.5" />
                  <span className="sr-only">MCP server</span>
                </span>
              )}
              {api.skills.length > 0 && (
                <span title="Official Agent Skills" className="text-violet-600 dark:text-violet-400">
                  <Puzzle aria-hidden="true" className="size-3.5" />
                  <span className="sr-only">Agent Skills</span>
                </span>
              )}
            </li>
          ))}
        </ul>

        {entries.length > 0 && (
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div role="radiogroup" aria-label="Coding agent" className="flex rounded-lg border bg-muted/40 p-0.5">
                {CODING_AGENTS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={agent === a.id}
                    onClick={() => setAgent(a.id)}
                    className={cn(
                      "h-6 rounded-md px-2 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                      agent === a.id
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-muted-foreground">
                Remote servers ask you to sign in on first use.
              </span>
            </div>
            <CodeBox title={file} value={mcpConfigFile(entries, agent)} label={`Copy ${file}`} />
            {env.length > 0 && (
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Set in your environment: {env.map((e) => e.name).join(", ")}
              </p>
            )}
          </div>
        )}

        {skillLines.length > 0 && (
          <CodeBox title="Install Agent Skills" value={skillLines.join("\n")} label="Copy skills commands" />
        )}
      </div>
    </details>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section aria-label="MCP servers & Agent Skills" className="mb-3 rounded-xl border bg-card">
      <h3 className="flex items-center gap-2 px-3.5 pt-2.5 text-sm font-medium">
        <Plug aria-hidden="true" className="size-4 text-sky-500" />
        MCP servers & Agent Skills
      </h3>
      {children}
    </section>
  )
}

function CodeBox({ title, value, label }: { title: string; value: string; label: string }) {
  return (
    <div className="overflow-hidden rounded-lg bg-zinc-950 ring-1 ring-white/10">
      <div className="flex h-8 items-center justify-between border-b border-white/10 pr-1 pl-3">
        <span className="font-display text-[11px] text-zinc-400">{title}</span>
        <CopyButton value={value} label={label} tone="onDark" />
      </div>
      <pre className="max-h-56 overflow-auto px-3 py-2 font-display text-[12px] leading-relaxed">
        {value.split("\n").map((line, i) => (
          <span key={i} className={cn("block min-h-lh", line.startsWith("#") ? "text-zinc-500" : "text-zinc-100")}>
            {line}
          </span>
        ))}
      </pre>
    </div>
  )
}
