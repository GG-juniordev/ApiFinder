"use client"

import { useEffect, useRef, useState, type RefObject } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react"
import {
  Check,
  Download,
  FolderArchive,
  KeyRound,
  Layers,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { BrowserFrame } from "@/components/marketing/browser-frame"
import { MiniApiCard } from "@/components/marketing/mini-api-card"
import { EASE_OUT } from "@/components/marketing/reveal"
import { CATALOG_SIZE_LABEL, SHOWCASE_APIS, showcaseApi } from "@/lib/marketing/showcase"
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

/* -------------------------------------------------------------------------- */
/* Timeline                                                                    */
/* -------------------------------------------------------------------------- */

const STACK = [
  { slug: "supabase", tier: "Free", why: "Auth + Postgres" },
  { slug: "resend", tier: "Free", why: "Transactional email" },
  { slug: "stripe", tier: "Best value", why: "Payments" },
] as const

const PROMPT = "SaaS with auth, email and payments. TypeScript, pnpm, Strictly Free."

const TREE = [
  { path: ".claude/skills/", note: "supabase · resend · stripe" },
  { path: ".cursor/rules/", note: "3 rules" },
  { path: ".mcp.json", note: "2 MCP servers" },
  { path: ".env.example", note: "4 keys" },
] as const

/**
 * 0 idle · 1 prompt typed · 2 thinking · 3..5 picks land (and light up their
 * cards in the grid) · 6 building the .zip · 7 done
 */
type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
const TIMELINE: [Stage, number][] = [
  [1, 250],
  [2, 1300],
  [3, 2000],
  [4, 2450],
  [5, 2900],
  [6, 3700],
  [7, 5200],
]
const BUILD_MS = 5200 - 3700

/** Plays once when the preview is mostly in view; `replay` restarts it. */
function useStackTimeline(root: RefObject<HTMLElement | null>) {
  const reduceMotion = useReducedMotion()
  const inView = useInView(root, { once: true, amount: 0.45 })
  const [stage, setStage] = useState<Stage>(0)
  const [run, setRun] = useState(0)

  useEffect(() => {
    if (!inView) return
    const timers = reduceMotion
      ? [setTimeout(() => setStage(7), 0)]
      : [
          setTimeout(() => setStage(0), 0),
          ...TIMELINE.map(([next, at]) => setTimeout(() => setStage(next), at)),
        ]
    return () => timers.forEach(clearTimeout)
  }, [inView, reduceMotion, run])

  return { stage, replay: () => setRun((n) => n + 1) }
}

/* -------------------------------------------------------------------------- */
/* Preview                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * A miniature of the real product. The Explore grid's filters work; the AI
 * Architect drawer plays the core flow once (prompt → picks → Agent Skills
 * .zip), and each pick lights up its card in the grid so both halves read
 * as one product.
 */
export function HeroPreview() {
  const reduceMotion = useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const { stage, replay } = useStackTimeline(root)
  const [filter, setFilter] = useState<FilterId>("all")
  const apis = filtered(filter)
  const picks = Math.max(0, Math.min(3, stage - 2))
  const inStack = new Set<string>(STACK.slice(0, picks).map((p) => p.slug))

  return (
    <div ref={root}>
      <BrowserFrame url="apifinder.dev/explore">
        {/* grid-cols-1 (minmax(0,1fr)), not the implicit `auto` column: that one
            grows to its widest nowrap line and spills past the frame on phones. */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_330px]">
          {/* Explore */}
          <div className="p-3 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-3 text-xs text-slate-500 sm:max-w-xs dark:bg-background">
                <Search aria-hidden="true" className="size-3.5" />
                Search {CATALOG_SIZE_LABEL} APIs
                <kbd className="ml-auto rounded border border-slate-200 px-1 font-display text-[10px] text-slate-400">
                  ⌘K
                </kbd>
              </div>
              <div role="group" aria-label="Filter preview by pricing" className="flex gap-1">
                {FILTERS.map(({ id, label }) => {
                  const active = filter === id
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(id)}
                      // No layout animation here: the preview sits in a tilted,
                      // scroll-linked stage, which throws off Motion's layout
                      // measurements and makes shared-layout elements jump.
                      className={cn(
                        "h-8 rounded-md px-3 text-xs font-medium ring-inset transition-[color,background-color,box-shadow] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                        active
                          ? "bg-slate-100 text-slate-950 ring-1 ring-slate-200/80"
                          : "text-slate-500 hover:text-slate-900"
                      )}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            <ul className="mt-4 grid min-h-[300px] grid-cols-2 content-start gap-3 sm:mt-5 sm:grid-cols-3 sm:gap-4">
              <AnimatePresence mode="popLayout" initial={false}>
                {apis.map((api, i) => (
                  <motion.li
                    key={api.slug}
                    // Fade only (no `layout`): see the filter buttons above.
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduceMotion ? undefined : { opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.25, ease: EASE_OUT }}
                    className={cn(i >= 4 && "max-sm:hidden")}
                  >
                    <MiniApiCard api={api} priority={i < 3} keyBadge selected={inStack.has(api.slug)} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>

          {/* AI Architect drawer */}
          <div className="border-t border-slate-200/80 bg-slate-50/60 p-3 sm:p-5 lg:border-t-0 lg:border-l">
            <ArchitectDrawer stage={stage} picks={picks} onReplay={replay} />
          </div>
        </div>
      </BrowserFrame>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* AI Architect drawer                                                         */
/* -------------------------------------------------------------------------- */

const WORDS = PROMPT.split(" ")

function ArchitectDrawer({
  stage,
  picks,
  onReplay,
}: {
  stage: Stage
  picks: number
  onReplay: () => void
}) {
  const reduceMotion = useReducedMotion()
  const thinking = stage === 2
  const building = stage === 6
  const done = stage === 7

  return (
    <div className="flex h-full min-h-[430px] flex-col">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
          <Sparkles
            aria-hidden="true"
            className={cn("size-3.5 text-sky-500", thinking && "motion-safe:animate-pulse")}
          />
          AI Architect
        </p>
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white px-2 py-0.5 text-[11px] text-slate-600 tabular-nums dark:bg-background">
          <Layers aria-hidden="true" className="size-3 text-sky-500" />
          Stack ·{" "}
          <motion.span
            key={picks}
            initial={reduceMotion || picks === 0 ? false : { y: -6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 26 }}
            className="inline-block"
          >
            {picks}
          </motion.span>
        </span>
      </div>

      {/* The prompt, typed in word by word; the full text reserves its space. */}
      <p className="mt-4 ml-auto w-fit max-w-[92%] rounded-lg rounded-br-sm bg-slate-900 px-3 py-2 text-xs text-slate-100">
        {WORDS.map((word, i) => (
          <motion.span
            key={i}
            initial={false}
            animate={{ opacity: stage >= 1 ? 1 : 0 }}
            transition={{ duration: 0.12, delay: stage >= 1 && !reduceMotion ? i * 0.07 : 0 }}
          >
            {word}
            {i < WORDS.length - 1 ? " " : ""}
          </motion.span>
        ))}
      </p>

      <ul className="mt-3 space-y-2" aria-label="Recommended stack">
        {STACK.map((pick, i) => {
          const api = showcaseApi(pick.slug)
          const shown = i < picks
          const pending = !shown && stage >= 2 && stage < 6
          return (
            <li key={pick.slug} className="relative h-12">
              {/* Thinking: a shimmer holds each slot until its pick lands. */}
              <div
                className={cn(
                  "absolute inset-0 overflow-hidden rounded-lg bg-slate-100 transition-opacity duration-200",
                  pending ? "opacity-100" : "opacity-0"
                )}
              >
                <div className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/90 to-transparent motion-safe:animate-shimmer dark:via-white/10" />
              </div>
              <div
                className={cn(
                  "absolute inset-0 flex items-center gap-2.5 rounded-lg border bg-white px-2.5 dark:bg-background transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  shown ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0",
                  pick.tier === "Best value" ? "border-sky-300" : "border-slate-200/80"
                )}
              >
                <ApiLogo name={api.name} logoUrl={api.logoUrl} className="size-7" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-slate-900">{api.name}</span>
                  <span className="block truncate text-[11px] text-slate-500">{pick.why}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-0.5">
                  <span
                    className={cn(
                      "text-[11px] font-semibold",
                      pick.tier === "Free" ? "text-emerald-700" : "text-sky-700"
                    )}
                  >
                    {pick.tier}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500">
                    <KeyRound aria-hidden="true" className="size-2.5" />
                    Get Key
                  </span>
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      {/* Export */}
      <div className="mt-auto pt-4">
        <div
          className={cn(
            "relative flex h-9 w-full items-center justify-center gap-2 overflow-hidden rounded-lg text-xs font-semibold transition-[background-color,color,box-shadow,opacity] duration-300",
            done
              ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
              : "bg-sky-500 text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]",
            stage < 5 && "opacity-55"
          )}
        >
          {/* Build progress, filling the button while the .zip is written. */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-y-0 left-0 w-full origin-left bg-white/30 ease-linear",
              building ? "scale-x-100 transition-transform" : "scale-x-0"
            )}
            style={building ? { transitionDuration: `${BUILD_MS - 150}ms` } : undefined}
          />
          <span className="relative flex items-center gap-2">
            {building ? (
              <>
                <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                Building skills for 3 APIs…
              </>
            ) : done ? (
              <>
                <Check aria-hidden="true" className="size-3.5" />
                apifinder-stack-skills.zip
              </>
            ) : (
              <>
                <Download aria-hidden="true" className="size-3.5" />
                Download Agent Skills (.zip)
              </>
            )}
          </span>
        </div>

        <div className="mt-2.5 h-[132px] overflow-hidden rounded-lg bg-zinc-950 px-3 py-2.5 font-display text-[11px] leading-[1.75] ring-1 ring-black/5">
          <AnimatePresence mode="wait" initial={false}>
            {done ? (
              <motion.ul
                key="tree"
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } } }}
              >
                <motion.li
                  variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}
                  className="flex items-center gap-1.5 text-zinc-300"
                >
                  <FolderArchive aria-hidden="true" className="size-3 text-violet-400" />
                  apifinder-stack-skills.zip
                </motion.li>
                {TREE.map((row, i) => (
                  <motion.li
                    key={row.path}
                    variants={{
                      hidden: { opacity: 0, x: -6 },
                      show: { opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE_OUT } },
                    }}
                    className="flex items-baseline gap-2 whitespace-nowrap"
                  >
                    <span className="text-zinc-600">{i === TREE.length - 1 ? "└─" : "├─"}</span>
                    <span className="text-sky-300">{row.path}</span>
                    <span className="truncate text-zinc-500">{row.note}</span>
                  </motion.li>
                ))}
              </motion.ul>
            ) : (
              <motion.div
                key={building ? "building" : "waiting"}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex h-full items-center justify-center gap-2 text-zinc-500"
              >
                {building ? (
                  <>
                    <span className="size-1.5 rounded-full bg-sky-400 motion-safe:animate-pulse" />
                    Writing SKILL.md, rules and MCP config…
                  </>
                ) : (
                  "Skills, rules and MCP config"
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={onReplay}
          disabled={!done}
          className="mt-2 ml-auto flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-slate-500 transition-colors outline-none hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-sky-500 disabled:invisible"
        >
          <RotateCcw aria-hidden="true" className="size-3" />
          Replay
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {done ? "Agent Skills bundle ready: apifinder-stack-skills.zip" : ""}
      </span>
    </div>
  )
}
