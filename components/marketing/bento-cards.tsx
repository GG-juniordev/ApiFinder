"use client"

import { useRef, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ArrowUpRight, Check, Copy } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { MiniApiCard } from "@/components/marketing/mini-api-card"
import { EASE_OUT } from "@/components/marketing/reveal"
import { SoonBadge } from "@/components/pricing/plan-features"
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
    <div className="px-6 pt-6 sm:px-8 sm:pt-8">
      <h3 className="text-lg font-semibold tracking-tight text-zinc-50">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-zinc-400">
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
}: {
  id: string
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  size?: "sm" | "md"
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex max-w-full min-w-0 [scrollbar-width:none] overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950/60 p-0.5"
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
              active ? "text-zinc-50" : "text-zinc-500 hover:text-zinc-200"
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
                className="absolute inset-0 rounded-md bg-zinc-800"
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
      <div className="mt-auto px-6 pt-6 pb-6 sm:px-8 sm:pb-8">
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
          <span className="ml-auto text-xs text-zinc-500 tabular-nums">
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
            <li className="col-span-full flex items-center justify-center rounded-xl border border-dashed border-zinc-800 text-xs text-zinc-500">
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
      <ul className="mx-6 mt-6 mb-6 divide-y divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 sm:mx-8 sm:mb-8 lg:mt-auto">
        {KEY_APIS.map((api) => (
          <li key={api.slug}>
            <a
              href={api.keyUrl ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="group/key flex items-center gap-3 px-3 py-3 transition-colors outline-none hover:bg-zinc-900 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset"
            >
              <ApiLogo
                name={api.name}
                logoUrl={api.logoUrl}
                className="size-9"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-zinc-100">
                  {api.name}
                </span>
                <span className="block truncate text-xs text-zinc-500">
                  {api.keyUrl ? shortUrl(api.keyUrl) : ""}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-zinc-400 transition-colors group-hover/key:text-zinc-50">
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
      <div className="mt-auto px-6 pt-6 pb-6 sm:px-8 sm:pb-8">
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
          <Segmented
            id="arch-pm"
            label="Package manager"
            size="sm"
            options={PMS[language]}
            value={manager.value}
            onChange={(next) => rethink(() => setPm(next))}
          />
          <Segmented
            id="arch-budget"
            label="Budget"
            size="sm"
            options={[
              { value: "free", label: "Free" },
              { value: "value", label: "Best value" },
            ]}
            value={budget}
            onChange={(next) => rethink(() => setBudget(next))}
          />
        </div>

        {/* Chat */}
        <div className="mt-4 space-y-3" aria-live="polite">
          <p className="ml-auto w-fit max-w-[85%] rounded-lg bg-zinc-800 px-3 py-2 text-xs text-zinc-200">
            SaaS with auth, email and payments in {language} ({manager.label})
          </p>

          <div className="min-h-[200px]">
            {thinking ? (
              <div className="space-y-2" aria-label="Thinking">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="relative h-12 overflow-hidden rounded-lg bg-zinc-900"
                  >
                    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-linear-to-r from-transparent via-zinc-700/40 to-transparent" />
                  </div>
                ))}
              </div>
            ) : (
              <motion.ul
                key={`${language}-${manager.value}-${budget}`}
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.07 } } }}
                className="space-y-2"
              >
                {recs.map((rec, i) => {
                  const api = rec.slug ? showcaseApi(rec.slug) : null
                  return (
                    <motion.li
                      key={rec.name}
                      variants={{
                        hidden: { opacity: 0, y: 6 },
                        show: {
                          opacity: 1,
                          y: 0,
                          transition: { duration: 0.3, ease: EASE_OUT },
                        },
                      }}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg border px-2.5 py-2",
                        i === recommended
                          ? "border-sky-500/50"
                          : "border-zinc-800"
                      )}
                    >
                      <ApiLogo
                        name={rec.name}
                        logoUrl={api?.logoUrl ?? null}
                        className="size-7"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-100">
                          {rec.name}
                          {i === recommended && (
                            <span className="text-[11px] font-medium text-sky-400">
                              Top pick
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-[11px] text-zinc-500">
                          {rec.why}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-0.5">
                        <span
                          className={cn(
                            "text-[11px] font-medium",
                            rec.tier === "Free"
                              ? "text-emerald-400"
                              : "text-amber-300"
                          )}
                        >
                          {rec.tier}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          {rec.source}
                        </span>
                      </span>
                    </motion.li>
                  )
                })}
              </motion.ul>
            )}
            <code className="mt-3 block truncate rounded-md bg-zinc-900 px-3 py-2 font-display text-[11px] text-zinc-300">
              <span className="text-zinc-500">$</span> {install}
            </code>
          </div>
        </div>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Agent setup prompt + MCP / Skills                                        */
/* -------------------------------------------------------------------------- */

const AGENTS = [
  { value: "claude", label: "Claude Code", file: "CLAUDE.md" },
  { value: "cursor", label: "Cursor", file: ".cursor/rules/stack.mdc" },
  { value: "windsurf", label: "Windsurf", file: ".windsurfrules" },
] as const
type AgentId = (typeof AGENTS)[number]["value"]

function promptLines(agent: AgentId) {
  const file = AGENTS.find((a) => a.value === agent)!.file
  return [
    { tone: "comment", text: `# ${file}: generated by API Finder` },
    { tone: "heading", text: "## Stack" },
    { tone: "text", text: "- Next.js + TypeScript, package manager: pnpm" },
    {
      tone: "text",
      text: "- Supabase (auth, Postgres) · Stripe (billing) · Resend (email)",
    },
    { tone: "heading", text: "## Setup" },
    { tone: "code", text: "pnpm add @supabase/supabase-js stripe resend" },
    {
      tone: "text",
      text: "- Env: SUPABASE_URL, STRIPE_SECRET_KEY, RESEND_API_KEY",
    },
    { tone: "text", text: "- Verify Stripe webhooks with the signing secret" },
  ] as const
}

const MCP_SERVERS = ["stripe", "supabase"].map(showcaseApi)

export function AgentPromptCard() {
  const [agent, setAgent] = useState<AgentId>("claude")
  const lines = promptLines(agent)
  const { copied, copy } = useCopy(lines.map((l) => l.text).join("\n"))

  return (
    <>
      <CardHeader
        title="A setup prompt for your coding agent"
        description="Turn a project chat into instructions for Claude Code, Cursor or Windsurf, with install commands and env vars."
      />
      <div className="mt-auto px-6 pt-6 pb-6 sm:px-8 sm:pb-8">
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-2 py-1.5">
            <Segmented
              id="agent"
              label="Coding agent"
              size="sm"
              options={AGENTS}
              value={agent}
              onChange={setAgent}
            />
            <button
              type="button"
              onClick={copy}
              className="flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-zinc-400 transition-colors outline-none hover:bg-zinc-800 hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {copied ? (
                <Check aria-hidden="true" className="size-3.5" />
              ) : (
                <Copy aria-hidden="true" className="size-3.5" />
              )}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <motion.pre
            key={agent}
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.045 } } }}
            className="min-h-[196px] [scrollbar-width:thin] overflow-x-auto px-4 py-3 font-display text-[11px] leading-[1.7]"
          >
            {lines.map((line, i) => (
              <motion.span
                key={i}
                variants={{
                  hidden: { opacity: 0 },
                  show: { opacity: 1, transition: { duration: 0.2 } },
                }}
                className={cn(
                  "block whitespace-pre",
                  line.tone === "comment" && "text-zinc-500",
                  line.tone === "heading" && "mt-1 font-semibold text-zinc-100",
                  line.tone === "text" && "text-zinc-300",
                  line.tone === "code" && "text-sky-300"
                )}
              >
                {line.tone === "code" ? `$ ${line.text}` : line.text}
              </motion.span>
            ))}
          </motion.pre>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] text-zinc-400">
              Detected MCP servers and Agent Skills
            </p>
            <SoonBadge />
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {MCP_SERVERS.map((api) => (
              <li
                key={api.slug}
                className="flex h-7 items-center gap-1.5 rounded-md border border-zinc-800 pr-2.5 pl-1 text-xs text-zinc-300"
              >
                <ApiLogo
                  name={api.name}
                  logoUrl={api.logoUrl}
                  className="size-5"
                />
                {api.name} MCP
              </li>
            ))}
            {["stripe-best-practices", "supabase-postgres"].map((skill) => (
              <li
                key={skill}
                className="flex h-7 items-center rounded-md border border-dashed border-zinc-800 px-2.5 font-display text-[11px] text-zinc-500"
              >
                skill: {skill}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}
