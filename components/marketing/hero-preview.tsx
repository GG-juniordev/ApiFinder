"use client"

import { useRef, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Check, Copy, Search } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { BrowserFrame } from "@/components/marketing/browser-frame"
import { MiniApiCard } from "@/components/marketing/mini-api-card"
import { EASE_OUT } from "@/components/marketing/reveal"
import { AI_MODEL_LABELS } from "@/lib/pricing"
import {
  CATALOG_SIZE_LABEL,
  SHOWCASE_APIS,
  showcaseApi,
} from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

const FILTERS = [
  { id: "all", label: "All" },
  { id: "free", label: "Free tier" },
  { id: "paid", label: "Paid" },
] as const
type FilterId = (typeof FILTERS)[number]["id"]

const GRID_SIZE = 6

function filtered(filter: FilterId) {
  const list =
    filter === "all"
      ? SHOWCASE_APIS
      : SHOWCASE_APIS.filter((api) =>
          filter === "paid" ? api.pricing === "Paid" : api.pricing !== "Paid"
        )
  return list.slice(0, GRID_SIZE)
}

const AGENT_PROMPT = [
  "You are setting up a TypeScript SaaS (pnpm).",
  "Install: pnpm add @supabase/supabase-js stripe resend",
  "1. Supabase: auth + Postgres. Env: SUPABASE_URL, SUPABASE_ANON_KEY",
  "2. Stripe: Checkout + webhooks. Env: STRIPE_SECRET_KEY",
  "3. Resend: transactional email. Env: RESEND_API_KEY",
].join("\n")

/**
 * Interactive mini version of the app: an Explore grid with working
 * filters, and the AI Architect's answer beside it. Motion only answers
 * clicks (filtering, copying).
 */
export function HeroPreview() {
  const reduceMotion = useReducedMotion()
  const [filter, setFilter] = useState<FilterId>("all")
  const apis = filtered(filter)

  return (
    <BrowserFrame url="apifinder.dev/explore">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Explore */}
        <div className="p-3 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-zinc-800 px-3 text-xs text-zinc-500 sm:max-w-xs">
              <Search aria-hidden="true" className="size-3.5" />
              Search {CATALOG_SIZE_LABEL} APIs
              <kbd className="ml-auto text-[11px] text-zinc-600">⌘K</kbd>
            </div>
            <div
              role="group"
              aria-label="Filter preview by pricing"
              className="flex gap-1"
            >
              {FILTERS.map(({ id, label }) => {
                const active = filter === id
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(id)}
                    className={cn(
                      "relative h-8 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                      active
                        ? "text-zinc-50"
                        : "text-zinc-500 hover:text-zinc-200"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-filter"
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 40,
                        }}
                        className="absolute inset-0 rounded-md bg-zinc-800"
                      />
                    )}
                    <span className="relative">{label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <ul className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:grid-cols-3 sm:gap-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {apis.map((api, i) => (
                <motion.li
                  key={api.slug}
                  layout={!reduceMotion}
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.25, ease: EASE_OUT }}
                  className={cn(i >= 4 && "max-sm:hidden")}
                >
                  <MiniApiCard api={api} priority={i < 3} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>

        {/* AI Architect */}
        <div className="border-t border-zinc-800 p-3 sm:p-5 lg:border-t-0 lg:border-l">
          <ArchitectPanel />
        </div>
      </div>
    </BrowserFrame>
  )
}

const RECS = [
  { slug: "supabase", name: "Supabase", tier: "Free", source: "our catalog" },
  { slug: null, name: "Loops", tier: "Free", source: "the web" },
  { slug: "stripe", name: "Stripe", tier: "Best value", source: "our catalog" },
] as const

function ArchitectPanel() {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  async function copy() {
    try {
      await navigator.clipboard.writeText(AGENT_PROMPT)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard blocked: nothing to do in a preview */
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-zinc-100">AI Architect</p>
        <span className="text-[11px] text-zinc-500">
          Claude {AI_MODEL_LABELS.paid}
        </span>
      </div>

      <p className="mt-4 ml-auto w-fit max-w-[90%] rounded-lg bg-zinc-800 px-3 py-2 text-xs text-zinc-200">
        SaaS with auth, payments and email. TypeScript, pnpm.
      </p>

      <ul className="mt-4 divide-y divide-zinc-800 rounded-lg border border-zinc-800">
        {RECS.map((rec) => {
          const api = rec.slug ? showcaseApi(rec.slug) : null
          return (
            <li
              key={rec.name}
              className="flex items-center gap-2.5 px-2.5 py-2"
            >
              <ApiLogo
                name={rec.name}
                logoUrl={api?.logoUrl ?? null}
                className="size-7"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-zinc-100">
                  {rec.name}
                </span>
                <span className="block text-[11px] text-zinc-500">
                  From {rec.source}
                </span>
              </span>
              <span
                className={cn(
                  "text-[11px] font-medium",
                  rec.tier === "Free" ? "text-emerald-400" : "text-amber-300"
                )}
              >
                {rec.tier}
              </span>
            </li>
          )
        })}
      </ul>

      <div className="mt-auto pt-4">
        <button
          type="button"
          onClick={copy}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-zinc-50 text-xs font-semibold text-zinc-950 transition-colors outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          {copied ? (
            <>
              <Check aria-hidden="true" className="size-3.5" />
              Copied
            </>
          ) : (
            <>
              <Copy aria-hidden="true" className="size-3.5" />
              Copy agent prompt
            </>
          )}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? "Agent prompt copied" : ""}
      </span>
    </div>
  )
}
