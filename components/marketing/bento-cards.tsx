"use client"

import { useRef, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ArrowUpRight, Braces, Check, Copy, FileText, FolderArchive, KeyRound } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { MiniApiCard } from "@/components/marketing/mini-api-card"
import { EASE_OUT } from "@/components/marketing/reveal"
import type { Language } from "@/lib/apis/constants"
import { SHOWCASE_APIS, showcaseApi } from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

/* -------------------------------------------------------------------------- */
/* Shared bits                                                                 */
/* -------------------------------------------------------------------------- */

function CardHeader({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="px-5 pt-5 sm:px-8 sm:pt-8">
      <h3 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-slate-950">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-slate-600">
        {description}
      </p>
    </div>
  )
}

/** Segmented control with an animated active pill. */
function Segmented<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
  size = "md",
  className,
}: {
  id: string
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  size?: "sm" | "md"
  className?: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "inline-flex max-w-full min-w-0 [scrollbar-width:none] overflow-x-auto rounded-lg border border-slate-200/80 bg-slate-50 p-0.5",
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative shrink-0 rounded-md font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
              size === "sm" ? "h-7 px-2.5 text-[11px]" : "h-8 px-3 text-xs",
              active ? "text-slate-950" : "text-slate-9500 hover:text-slate-900"
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
                className="absolute inset-0 rounded-md bg-white shadow-[0_1px_2px_rgb(15_23_42/0.08)] ring-1 ring-slate-200/80 dark:bg-muted"
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}

function useCopy(text: string) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard blocked */
    }
  }
  return { copied, copy }
}

/* -------------------------------------------------------------------------- */
/* 1. Directory                                                                */
/* -------------------------------------------------------------------------- */

const DIR_LANGUAGES = [
  { value: "TypeScript", label: "TypeScript" },
  { value: "Python", label: "Python" },
  { value: "Go", label: "Go" },
  { value: "Rust", label: "Rust" },
] as const satisfies readonly { value: Language; label: string }[]

const DIR_PRICING = [
  { value: "any", label: "Any price" },
  { value: "free", label: "Free tier" },
  { value: "paid", label: "Paid" },
] as const

export function DirectoryCard() {
  const reduceMotion = useReducedMotion()
  const [language, setLanguage] =
    useState<(typeof DIR_LANGUAGES)[number]["value"]>("TypeScript")
  const [pricing, setPricing] =
    useState<(typeof DIR_PRICING)[number]["value"]>("any")

  const results = SHOWCASE_APIS.filter(
    (api) =>
      api.languages.includes(language) &&
      (pricing === "any" ||
        (pricing === "paid" ? api.pricing === "Paid" : api.pricing !== "Paid"))
  )

  return (
    <>
      <CardHeader
        title="A catalog you can scan in seconds"
        description="Every API gets a card with its logo, SDK languages and pricing. Filter by language and price."
      />
      <div className="mt-auto px-5 pt-6 pb-5 sm:px-8 sm:pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            id="dir-lang"
            label="Language"
            options={DIR_LANGUAGES}
            value={language}
            onChange={setLanguage}
          />
          <Segmented
            id="dir-price"
            label="Pricing"
            options={DIR_PRICING}
            value={pricing}
            onChange={setPricing}
          />
          <span className="ml-auto text-xs text-slate-9500 tabular-nums">
            {results.length} {results.length === 1 ? "result" : "results"}
          </span>
        </div>
        <ul className="mt-4 grid min-h-[168px] grid-cols-2 gap-3 sm:grid-cols-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {results.slice(0, 4).map((api) => (
              <motion.li
                key={api.slug}
                layout={!reduceMotion}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.28, ease: EASE_OUT }}
              >
                <MiniApiCard api={api} />
              </motion.li>
            ))}
          </AnimatePresence>
          {results.length === 0 && (
            <li className="col-span-full flex items-center justify-center rounded-xl border border-dashed border-slate-200/80 text-xs text-slate-9500">
              No paid {language} APIs here. Try another filter.
            </li>
          )}
        </ul>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Get API Key                                                              */
/* -------------------------------------------------------------------------- */

const KEY_APIS = ["stripe", "openai", "supabase"].map(showcaseApi)

function shortUrl(url: string) {
  const { host, pathname } = new URL(url)
  return `${host.replace(/^www\./, "")}${pathname.replace(/\/$/, "")}`
}

export function GetKeyCard() {
  return (
    <>
      <CardHeader
        title="Get keys in one click"
        description="Each listing links straight to the provider's API key page."
      />
      <ul className="mx-5 mt-6 mb-5 divide-y divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/80 sm:mx-8 sm:mb-8 lg:mt-auto">
        {KEY_APIS.map((api) => (
          <li key={api.slug}>
            <a
              href={api.keyUrl ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="group/key flex items-center gap-3 px-3 py-3 transition-colors outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset"
            >
              <ApiLogo
                name={api.name}
                logoUrl={api.logoUrl}
                className="size-9"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-slate-900">
                  {api.name}
                </span>
                <span className="block truncate text-xs text-slate-9500">
                  {api.keyUrl ? shortUrl(api.keyUrl) : ""}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-slate-600 transition-colors group-hover/key:text-slate-950">
                Get key
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3 transition-transform motion-safe:group-hover/key:translate-x-0.5 motion-safe:group-hover/key:-translate-y-0.5"
                />
              </span>
              <span className="sr-only">(opens {api.name} in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. AI Solutions Architect                                                   */
/* -------------------------------------------------------------------------- */

type ArchLang = "TypeScript" | "Python" | "Rust"
type Budget = "free" | "value"

const PMS: Record<
  ArchLang,
  readonly { value: string; label: string; cmd: string }[]
> = {
  TypeScript: [
    { value: "pnpm", label: "pnpm", cmd: "pnpm add" },
    { value: "npm", label: "npm", cmd: "npm install" },
  ],
  Python: [
    { value: "uv", label: "uv", cmd: "uv add" },
    { value: "pip", label: "pip", cmd: "pip install" },
  ],
  Rust: [{ value: "cargo", label: "cargo", cmd: "cargo add" }],
}

type Rec = {
  name: string
  slug: string | null
  tier: "Free" | "Best value"
  source: "Our catalog" | "The web"
  pkg: string
  why: string
}

/** 2 Free + 1 Best Value per language, mixing catalog and web results. */
const RECS: Record<ArchLang, Rec[]> = {
  TypeScript: [
    {
      name: "Supabase",
      slug: "supabase",
      tier: "Free",
      source: "Our catalog",
      pkg: "@supabase/supabase-js",
      why: "Auth + Postgres, generous free tier",
    },
    {
      name: "Loops",
      slug: null,
      tier: "Free",
      source: "The web",
      pkg: "loops",
      why: "Email built for SaaS, free tier",
    },
    {
      name: "Stripe",
      slug: "stripe",
      tier: "Best value",
      source: "Our catalog",
      pkg: "stripe",
      why: "Payments, pay per transaction",
    },
  ],
  Python: [
    {
      name: "Supabase",
      slug: "supabase",
      tier: "Free",
      source: "Our catalog",
      pkg: "supabase",
      why: "Auth + Postgres, generous free tier",
    },
    {
      name: "Resend",
      slug: "resend",
      tier: "Free",
      source: "Our catalog",
      pkg: "resend",
      why: "Transactional email, free tier",
    },
    {
      name: "Polar",
      slug: null,
      tier: "Best value",
      source: "The web",
      pkg: "polar-sdk",
      why: "Merchant of record, handles tax",
    },
  ],
  Rust: [
    {
      name: "Supabase",
      slug: "supabase",
      tier: "Free",
      source: "Our catalog",
      pkg: "postgrest",
      why: "Postgres over REST, free tier",
    },
    {
      name: "Resend",
      slug: "resend",
      tier: "Free",
      source: "Our catalog",
      pkg: "resend-rs",
      why: "Rust SDK, free tier",
    },
    {
      name: "Stripe",
      slug: "stripe",
      tier: "Best value",
      source: "The web",
      pkg: "async-stripe",
      why: "Community crate, well maintained",
    },
  ],
}

export function ArchitectCard() {
  const reduceMotion = useReducedMotion()
  const [language, setLanguage] = useState<ArchLang>("TypeScript")
  const [pm, setPm] = useState("pnpm")
  const [budget, setBudget] = useState<Budget>("free")
  const [thinking, setThinking] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const manager = PMS[language].find((p) => p.value === pm) ?? PMS[language][0]
  const recs = RECS[language]
  const recommended = budget === "free" ? 0 : 2
  const install = `${manager.cmd} ${recs.map((r) => r.pkg).join(" ")}`

  function rethink(update: () => void) {
    update()
    if (reduceMotion) return
    setThinking(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setThinking(false), 550)
  }

  return (
    <>
      <CardHeader
        title="A stack that fits your toolchain"
        description="Choose a language, package manager and budget. Get two free picks and one best-value pick from our catalog and the web."
      />
      <div className="mt-auto px-5 pt-6 pb-5 sm:px-8 sm:pb-8">
        <div className="flex flex-wrap gap-2">
          <Segmented
            id="arch-lang"
            label="Language"
            size="sm"
            options={[
              { value: "TypeScript", label: "TypeScript" },
              { value: "Python", label: "Python" },
              { value: "Rust", label: "Rust" },
            ]}
            value={language}
            onChange={(next) =>
              rethink(() => {
                setLanguage(next)
                setPm(PMS[next][0].value)
              })
            }
          />
          {/* Fixed width so swapping pnpm/npm ↔ uv/pip ↔ cargo never shifts the row */}
          <Segmented
            id="arch-pm"
            label="Package manager"
            size="sm"
            className="w-24 [&>button]:flex-1"
            options={PMS[language]}
            value={manager.value}
            onChange={(next) => rethink(() => setPm(next))}
          />
          <Segmented
            id="arch-budget"
            label="Budget"
            size="sm"
            options={[
              { value: "free", label: "Strictly Free" },
              { value: "value", label: "Best value" },
            ]}
            value={budget}
            onChange={(next) => rethink(() => setBudget(next))}
          />
        </div>

        {/* Chat */}
        <div className="mt-4 space-y-3" aria-live="polite">
          <p className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-slate-900 px-3 py-2 text-xs text-slate-100">
            SaaS with auth, email and payments in {language} ({manager.label})
          </p>

          {/* Rows have a fixed height and stay mounted: the skeleton is an
              overlay on top of each row, so nothing below or above ever moves. */}
          <div>
            <ul className="space-y-2" aria-busy={thinking}>
              {recs.map((rec, i) => {
                const api = rec.slug ? showcaseApi(rec.slug) : null
                return (
                  <li
                    key={i}
                    className={cn(
                      "relative h-12 overflow-hidden rounded-lg border transition-colors duration-300",
                      i === recommended
                        ? "border-sky-300 bg-sky-50/40"
                        : "border-slate-200/80 bg-white dark:bg-background"
                    )}
                  >
                    <motion.div
                      initial={false}
                      animate={
                        thinking
                          ? { opacity: 0, y: 4, transition: { duration: 0 } }
                          : {
                              opacity: 1,
                              y: 0,
                              transition: {
                                duration: 0.3,
                                ease: EASE_OUT,
                                delay: 0.08 + i * 0.07,
                              },
                            }
                      }
                      className="flex h-full items-center gap-2.5 px-2.5"
                    >
                      <ApiLogo
                        name={rec.name}
                        logoUrl={api?.logoUrl ?? null}
                        className="size-7"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-900">
                          {rec.name}
                          {i === recommended && (
                            <span className="text-[11px] font-medium text-sky-700">
                              Top pick
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-[11px] text-slate-9500">
                          {rec.why}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-0.5">
                        <span
                          className={cn(
                            "text-[11px] font-medium",
                            rec.tier === "Free"
                              ? "text-emerald-700"
                              : "text-amber-700"
                          )}
                        >
                          {rec.tier}
                        </span>
                        <span className="text-[11px] text-slate-9500">
                          {rec.source}
                        </span>
                      </span>
                    </motion.div>
                    <AnimatePresence initial={false}>
                      {thinking && (
                        <motion.div
                          aria-hidden="true"
                          initial={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.2, ease: EASE_OUT }}
                          className="absolute inset-0 overflow-hidden bg-slate-100"
                        >
                          <div className="absolute inset-0 -translate-x-full animate-shimmer bg-linear-to-r from-transparent via-white/80 to-transparent dark:via-white/10" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                )
              })}
            </ul>
            <code className="mt-3 block truncate rounded-md bg-zinc-950 px-3 py-2 font-display text-[11px] text-zinc-300">
              <span className="text-zinc-500">$</span> {install}
            </code>
          </div>
        </div>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Agent Skills & MCP bundle (.zip)                                         */
/* -------------------------------------------------------------------------- */

const BUNDLE_AGENTS = [
  { value: "claude", label: "Claude Code" },
  { value: "cursor", label: "Cursor" },
  { value: "windsurf", label: "Windsurf" },
] as const
type BundleAgent = (typeof BUNDLE_AGENTS)[number]["value"]

function skill(slug: string, name: string, what: string, install: string, env: string, keyUrl: string) {
  return `---
name: ${slug}
description: "${what} Use when writing code that integrates ${name} in this project."
---

# ${name}

## Install
${install}

## Authentication & environment
- Get a key: ${keyUrl}
- ${env} (secret), read from the environment`
}

function rule(front: string, name: string, install: string, env: string) {
  return `---
${front}
---

# ${name}
${install}
- Read ${env} from the environment only
- Check the official docs before guessing endpoints`
}

/** Pretty-printed like the real export (lib/apis/agent-tooling-config.ts). */
function mcpConfig(agent: BundleAgent) {
  const server = (url: string) =>
    agent === "claude" ? { type: "http", url } : agent === "windsurf" ? { serverUrl: url } : { url }
  return JSON.stringify(
    {
      mcpServers: {
        stripe: server("https://mcp.stripe.com"),
        supabase: server("https://mcp.supabase.com/mcp"),
      },
    },
    null,
    2
  )
}

const ENV_EXAMPLE = `# --- Stripe ---
# Get key: https://dashboard.stripe.com/apikeys
STRIPE_SECRET_KEY=

# --- Supabase ---
# Get key: https://supabase.com/dashboard/project/_/settings/api
SUPABASE_URL=
SUPABASE_ANON_KEY=`

const STRIPE = {
  name: "Stripe",
  what: "Payments, subscriptions and billing.",
  install: "pnpm add stripe",
  env: "STRIPE_SECRET_KEY",
  keyUrl: "https://dashboard.stripe.com/apikeys",
}
const SUPABASE = {
  name: "Supabase",
  what: "Auth and Postgres.",
  install: "pnpm add @supabase/supabase-js",
  env: "SUPABASE_ANON_KEY",
  keyUrl: "https://supabase.com/dashboard/project/_/settings/api",
}

/** The same paths the real export writes (lib/ai/skills-bundle.ts). */
function bundleFiles(agent: BundleAgent) {
  const apis = [
    { slug: "stripe", ...STRIPE },
    { slug: "supabase", ...SUPABASE },
  ]
  const perApi = apis.map((a) =>
    agent === "claude"
      ? { path: `.claude/skills/${a.slug}/SKILL.md`, content: skill(a.slug, a.name, a.what, a.install, a.env, a.keyUrl) }
      : agent === "cursor"
        ? {
            path: `.cursor/rules/${a.slug}.mdc`,
            content: rule(`description: ${a.what} Use when integrating ${a.name}.\nglobs:\nalwaysApply: false`, a.name, a.install, a.env),
          }
        : {
            path: `.windsurf/rules/${a.slug}.md`,
            content: rule(`trigger: model_decision\ndescription: ${a.what} Use when integrating ${a.name}.`, a.name, a.install, a.env),
          }
  )
  const mcpPath = agent === "claude" ? ".mcp.json" : agent === "cursor" ? ".cursor/mcp.json" : ".windsurf/mcp_config.json"
  return [...perApi, { path: mcpPath, content: mcpConfig(agent) }, { path: ".env.example", content: ENV_EXAMPLE }]
}

const MCP_APIS = ["stripe", "supabase"].map(showcaseApi)

/** Editor-style tab label: "stripe/SKILL.md" for skills, else the file name. */
function tabLabel(path: string) {
  const parts = path.split("/")
  const name = parts[parts.length - 1]
  return name === "SKILL.md" ? `${parts[parts.length - 2]}/${name}` : name
}

function FileIcon({ path, className }: { path: string; className?: string }) {
  if (path.endsWith(".json")) return <Braces aria-hidden="true" className={cn("text-sky-400", className)} />
  if (path.endsWith(".env.example")) return <KeyRound aria-hidden="true" className={cn("text-amber-300", className)} />
  return <FileText aria-hidden="true" className={cn("text-violet-300", className)} />
}

type Token = { text: string; className?: string }

/**
 * Tiny line-based highlighter for the preview (no library): YAML front
 * matter and headings in Markdown, keys and strings in JSON, keys and
 * comments in .env files.
 */
function highlight(path: string, content: string): Token[][] {
  const lines = content.split("\n")
  if (path.endsWith(".json")) {
    return lines.map((line) => {
      const tokens: Token[] = []
      let last = 0
      for (const m of line.matchAll(/("(?:[^"\\]|\\.)*")(\s*:)?/g)) {
        if (m.index > last) tokens.push({ text: line.slice(last, m.index), className: "text-zinc-500" })
        tokens.push({ text: m[1], className: m[2] ? "text-sky-300" : "text-emerald-300" })
        if (m[2]) tokens.push({ text: m[2], className: "text-zinc-500" })
        last = m.index + m[0].length
      }
      if (last < line.length) tokens.push({ text: line.slice(last), className: "text-zinc-500" })
      return tokens
    })
  }
  if (path.endsWith(".env.example")) {
    return lines.map((line) => {
      if (line.startsWith("#")) return [{ text: line, className: "text-zinc-500" }]
      const eq = line.indexOf("=")
      return eq > 0
        ? [
            { text: line.slice(0, eq), className: "text-sky-300" },
            { text: line.slice(eq), className: "text-zinc-500" },
          ]
        : [{ text: line }]
    })
  }
  let frontMatter = false
  return lines.map((line, i) => {
    if (line === "---") {
      // The opening fence (first line) starts front matter; the next one ends it.
      frontMatter = i === 0
      return [{ text: line, className: "text-zinc-600" }]
    }
    if (frontMatter) {
      const colon = line.indexOf(":")
      return colon > 0
        ? [
            { text: line.slice(0, colon + 1), className: "text-sky-300" },
            { text: line.slice(colon + 1), className: "text-emerald-300/90" },
          ]
        : [{ text: line }]
    }
    if (/^#{1,3} /.test(line)) return [{ text: line, className: "font-semibold text-zinc-50" }]
    if (line.startsWith("- ")) return [{ text: "- ", className: "text-zinc-600" }, { text: line.slice(2) }]
    if (/^(pnpm|npm|yarn|bun) /.test(line)) return [{ text: "$ ", className: "text-zinc-600" }, { text: line, className: "text-zinc-100" }]
    return [{ text: line }]
  })
}

export function SkillsBundleCard() {
  const reduceMotion = useReducedMotion()
  const [agent, setAgent] = useState<BundleAgent>("claude")
  const [selected, setSelected] = useState(0)
  const files = bundleFiles(agent)
  const file = files[Math.min(selected, files.length - 1)]
  const { copied, copy } = useCopy(file.content)
  const crumbs = file.path.split("/")

  return (
    <>
      <CardHeader
        title="Agent Skills & MCP, zipped in one click"
        description="Download a .zip for your stack: a skill per API for Claude Code, rules for Cursor and Windsurf, MCP configs and a .env.example. Drop it in your repo root."
      />
      <div className="mt-auto px-5 pt-6 pb-5 sm:px-8 sm:pb-8">
        <Segmented
          id="bundle-agent"
          label="Coding agent"
          size="sm"
          options={BUNDLE_AGENTS}
          value={agent}
          onChange={(next) => {
            setAgent(next)
            setSelected(0)
          }}
        />

        <div className="mt-3 overflow-hidden rounded-xl bg-zinc-950 ring-1 ring-black/5">
          {/* Archive bar */}
          <div className="flex h-9 items-center justify-between gap-2 border-b border-white/10 pr-1.5 pl-3">
            <span className="flex min-w-0 items-center gap-1.5 font-display text-[11px] text-zinc-300">
              <FolderArchive aria-hidden="true" className="size-3.5 shrink-0 text-violet-400" />
              <span className="truncate">apifinder-stack-skills.zip</span>
              <span className="shrink-0 text-zinc-600">· {files.length} files</span>
            </span>
            <button
              type="button"
              onClick={copy}
              className="flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-zinc-400 transition-colors outline-none hover:bg-white/10 hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {copied ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
              {copied ? "Copied" : "Copy file"}
            </button>
          </div>

          {/* Editor-style file tabs: short names that wrap, never truncate or scroll */}
          <div role="tablist" aria-label="Files in the bundle" className="flex flex-wrap gap-1 border-b border-white/10 px-2 py-1.5">
            {files.map((f, i) => {
              const active = f.path === file.path
              return (
                <button
                  key={f.path}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={f.path}
                  onClick={() => setSelected(i)}
                  className={cn(
                    "flex h-7 items-center gap-1.5 rounded-md px-2 font-display text-[11px] whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    active ? "bg-white/9 text-zinc-50" : "text-zinc-400 hover:bg-white/4 hover:text-zinc-100"
                  )}
                >
                  <FileIcon path={f.path} className="size-3.5 shrink-0" />
                  {tabLabel(f.path)}
                </button>
              )
            })}
          </div>

          {/* Full path, then the file. Lines wrap (no sideways scroll); the
              scrollbar is hidden and a fade marks more content below. */}
          <div role="tabpanel" aria-label={file.path}>
            <p className="flex flex-wrap items-center px-3.5 pt-2.5 font-display text-[10.5px] text-zinc-500">
              {crumbs.map((part, i) => (
                <span key={i} className={cn(i === crumbs.length - 1 && "text-zinc-300")}>
                  {i > 0 && <span className="px-1 text-zinc-700">/</span>}
                  {part}
                </span>
              ))}
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.pre
                key={file.path}
                initial={reduceMotion ? false : { opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.16 }}
                tabIndex={0}
                className="h-50 scrollbar-none overflow-y-auto px-3.5 pt-2 pb-8 font-display text-[11px] leading-[1.75] wrap-anywhere whitespace-pre-wrap text-zinc-300 mask-[linear-gradient(to_bottom,black_78%,transparent)] outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset [&::-webkit-scrollbar]:hidden"
              >
                {highlight(file.path, file.content).map((tokens, i) => (
                  <span key={i} className="block min-h-[1.75em]">
                    {tokens.map((t, j) => (
                      <span key={j} className={t.className}>
                        {t.text}
                      </span>
                    ))}
                  </span>
                ))}
              </motion.pre>
            </AnimatePresence>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[13px] text-slate-600">Includes official MCP servers</span>
          {MCP_APIS.map((api) => (
            <span
              key={api.slug}
              className="flex h-7 items-center gap-1.5 rounded-md border border-slate-200/80 bg-white pr-2.5 pl-1 text-xs text-slate-700 dark:bg-background"
            >
              <ApiLogo name={api.name} logoUrl={api.logoUrl} className="size-5" />
              {api.name}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}
