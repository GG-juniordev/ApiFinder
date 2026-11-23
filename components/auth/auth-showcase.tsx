import { CheckCircle2, Sparkles, Zap } from "lucide-react"

import { ApiLogo } from "@/components/marketing/api-logo"
import {
  apiCatalog,
  methodStyles,
  type ApiEntry,
} from "@/lib/marketing/api-catalog"
import { LanguageBadges } from "@/components/marketing/languages"
import { cn } from "@/lib/utils"

const highlights = [
  "10,000+ endpoints in one searchable index",
  "Clean, auto-generated docs for every API",
  "AI integration code in Python, Go, Rust & more",
]

/** Mobbin-style mini listing card used in the background of the stack. */
function MiniApiCard({
  api,
  className,
}: {
  api: ApiEntry
  className?: string
}) {
  return (
    <div
      className={cn(
        "w-64 rounded-xl border border-white/10 bg-zinc-900/80 p-4 shadow-2xl shadow-black/50 backdrop-blur-md",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <ApiLogo api={api} className="size-9 text-sm" />
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold text-zinc-50">
            {api.name}
          </p>
          <p className="text-xs text-zinc-400">{api.category}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-md border border-white/10 bg-black/30 px-2 py-1.5 font-display text-[11px]">
        <span
          className={cn(
            "rounded px-1.5 py-px text-[10px] font-semibold",
            methodStyles[api.sample.method]
          )}
        >
          {api.sample.method}
        </span>
        <span className="truncate text-zinc-300">{api.sample.path}</span>
      </div>
    </div>
  )
}

/** Front card: request + AI-generated code. */
function AiCard() {
  return (
    <div className="w-[22rem] overflow-hidden rounded-xl border border-white/10 bg-zinc-950/85 shadow-2xl ring-1 shadow-black/60 ring-white/5 backdrop-blur-xl">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-display text-[11px] font-semibold text-sky-300">
          GET
        </span>
        <span className="truncate font-display text-xs text-zinc-300">
          api.weather.dev/v1/forecast
        </span>
        <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 font-display text-[10px] text-emerald-300">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          200 OK
        </span>
      </div>

      <div className="space-y-3 p-4">
        <div className="ml-auto w-fit rounded-lg rounded-br-sm bg-blue-600 px-3 py-2 text-xs text-white">
          Write a Python client for this endpoint
        </div>
        <div className="flex gap-2.5">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-300">
            <Sparkles className="size-3.5" />
          </span>
          <pre className="min-w-0 flex-1 overflow-hidden rounded-md border border-white/10 bg-black/40 p-3 font-display text-[11px] leading-5 text-zinc-300">
            <span className="text-violet-300">def</span>{" "}
            <span className="text-blue-300">get_forecast</span>(city):
            {"\n"}
            {"    "}res = requests.<span className="text-blue-300">get</span>(
            {"\n"}
            {"        "}
            <span className="text-sky-300">URL</span>, params={"{"}
            <span className="text-sky-300">&quot;city&quot;</span>: city{"}"})
            {"\n"}
            {"    "}
            <span className="text-violet-300">return</span> res.
            <span className="text-blue-300">json</span>()
            <span className="ml-0.5 inline-block h-3 w-1.5 translate-y-0.5 bg-sky-400 motion-safe:animate-caret-blink" />
          </pre>
        </div>
        <LanguageBadges limit={4} active="Python" />
      </div>
    </div>
  )
}

/**
 * Decorative brand panel for the auth pages: a composed product visual
 * (layered API cards, AI preview, floating stats) over a blueprint grid,
 * followed by the headline and key benefits.
 */
export function AuthShowcase() {
  const stripe = apiCatalog.find((api) => api.name === "Stripe")!
  const supabase = apiCatalog.find((api) => api.name === "Supabase")!

  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 p-10 xl:p-14">
      {/* Backdrop: subtle blueprint grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] mask-[radial-gradient(ellipse_75%_65%_at_50%_40%,black_30%,transparent_100%)] bg-size-[40px_40px]"
      />

      {/* Top: status pill */}
      <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pr-3 pl-1 text-xs text-zinc-300 backdrop-blur">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-2 py-0.5 font-display font-medium text-sky-300">
          <span className="size-1.5 rounded-full bg-sky-400" />
          Live
        </span>
        New APIs indexed every day
      </p>

      {/* Middle: layered product visual */}
      <div
        aria-hidden="true"
        className="relative flex min-h-80 flex-1 items-center justify-center py-6 xl:min-h-96 xl:py-8"
      >
        <div className="relative">
          <MiniApiCard
            api={stripe}
            className="absolute -top-16 -left-28 hidden -rotate-6 opacity-80 xl:[@media(min-height:52rem)]:block"
          />
          <MiniApiCard
            api={supabase}
            className="absolute -right-24 -bottom-14 hidden rotate-[5deg] opacity-80 xl:[@media(min-height:52rem)]:block"
          />

          <div className="relative motion-safe:animate-in motion-safe:duration-700 motion-safe:zoom-in-95 motion-safe:fade-in">
            <AiCard />
          </div>

          {/* Floating stat chips */}
          <div className="absolute -top-8 -right-16 flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/80 px-3 py-2 shadow-xl shadow-black/50 backdrop-blur-md motion-safe:animate-float">
            <Zap className="size-3.5 text-sky-400" />
            <span className="text-[11px] text-zinc-400">Median latency</span>
            <span className="font-display text-sm font-semibold text-zinc-50">
              84ms
            </span>
          </div>
          <div className="absolute -bottom-6 -left-12 flex items-center gap-2.5 rounded-xl border border-white/10 bg-zinc-900/80 px-3 py-2 shadow-xl shadow-black/50 backdrop-blur-md">
            <span className="flex size-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="size-3.5" />
            </span>
            <span className="text-xs font-medium text-zinc-100">
              Integration ready
            </span>
          </div>
        </div>
      </div>

      {/* Bottom: message */}
      <div className="max-w-md">
        <p className="font-display text-3xl leading-tight font-semibold tracking-tight text-white xl:text-4xl">
          Discover and integrate APIs,{" "}
          <span className="text-sky-400">at the speed of thought.</span>
        </p>
        <ul className="mt-6 space-y-2.5">
          {highlights.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2.5 text-sm text-zinc-300"
            >
              <CheckCircle2
                aria-hidden="true"
                className="size-4 shrink-0 text-sky-400"
              />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
