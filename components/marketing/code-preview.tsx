import type { CSSProperties, ReactNode } from "react"
import {
  CheckCircle2,
  CornerDownLeft,
  Search,
  Sparkles,
  Zap,
} from "lucide-react"

import { languages } from "@/components/marketing/languages"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------------ */
/* Dark syntax theme (all tokens ≥ 4.5:1 on zinc-900)                        */
/* ------------------------------------------------------------------------ */

type Children = { children: ReactNode }
const Key = ({ children }: Children) => (
  <span className="text-zinc-200">{children}</span>
)
const Str = ({ children }: Children) => (
  <span className="text-sky-400">{children}</span>
)
const Num = ({ children }: Children) => (
  <span className="text-amber-200">{children}</span>
)
const Kw = ({ children }: Children) => (
  <span className="text-violet-300">{children}</span>
)
const Fn = ({ children }: Children) => (
  <span className="text-blue-300">{children}</span>
)
const P = ({ children }: Children) => (
  <span className="text-zinc-400">{children}</span>
)

const sidebar = [
  { category: "Weather", apis: ["Weather.dev", "OpenSky"] },
  { category: "Payments", apis: ["Stripe", "Paddle"] },
  { category: "AI", apis: ["OpenAI", "Anthropic"] },
]
const activeApi = "Weather.dev"

const responseLines: ReactNode[] = [
  <P key="open">{"{"}</P>,
  <>
    {"  "}
    <Key>&quot;city&quot;</Key>
    <P>: </P>
    <Str>&quot;Lisbon&quot;</Str>
    <P>,</P>
  </>,
  <>
    {"  "}
    <Key>&quot;unit&quot;</Key>
    <P>: </P>
    <Str>&quot;celsius&quot;</Str>
    <P>,</P>
  </>,
  <>
    {"  "}
    <Key>&quot;forecast&quot;</Key>
    <P>: [</P>
  </>,
  <>
    {"    "}
    <P>{"{ "}</P>
    <Key>&quot;day&quot;</Key>
    <P>: </P>
    <Str>&quot;Mon&quot;</Str>
    <P>, </P>
    <Key>&quot;high&quot;</Key>
    <P>: </P>
    <Num>24</Num>
    <P>, </P>
    <Key>&quot;low&quot;</Key>
    <P>: </P>
    <Num>16</Num>
    <P>{" },"}</P>
  </>,
  <>
    {"    "}
    <P>{"{ "}</P>
    <Key>&quot;day&quot;</Key>
    <P>: </P>
    <Str>&quot;Tue&quot;</Str>
    <P>, </P>
    <Key>&quot;high&quot;</Key>
    <P>: </P>
    <Num>22</Num>
    <P>, </P>
    <Key>&quot;low&quot;</Key>
    <P>: </P>
    <Num>15</Num>
    <P>{" }"}</P>
  </>,
  <>
    {"  "}
    <P>],</P>
  </>,
  <>
    {"  "}
    <Key>&quot;updated_at&quot;</Key>
    <P>: </P>
    <Str>&quot;2026-11-22T09:00:00Z&quot;</Str>
  </>,
  <P key="close">{"}"}</P>,
]

/** Languages shown as tabs above the generated code; the first is active. */
const codeTabs = ["Python", "Go", "Rust", "Java", "C++"]

const generatedLines: ReactNode[] = [
  <span key="comment" className="text-zinc-400">
    {"# forecast.py"}
  </span>,
  <>
    <Kw>import</Kw> os, requests
  </>,
  <>
    KEY <P>=</P> os.environ<P>[</P>
    <Str>&quot;WEATHER_KEY&quot;</Str>
    <P>]</P>
  </>,
  <>
    <Kw>def</Kw> <Fn>get_forecast</Fn>
    <P>(</P>city<P>: </P>
    <Fn>str</Fn>
    <P>) -&gt; </P>
    <Fn>dict</Fn>
    <P>:</P>
  </>,
  <>
    {"    "}res <P>=</P> requests.<Fn>get</Fn>
    <P>(</P>
  </>,
  <>
    {"        "}
    <Str>&quot;https://api.weather.dev/v1/forecast&quot;</Str>
    <P>,</P>
  </>,
  <>
    {"        "}params<P>={"{"}</P>
    <Str>&quot;city&quot;</Str>
    <P>: </P>city<P>{"},"}</P>
  </>,
  <>
    {"        "}headers<P>={"{"}</P>
    <Str>&quot;Authorization&quot;</Str>
    <P>: </P>
    <Str>
      f&quot;Bearer {"{"}KEY{"}"}&quot;
    </Str>
    <P>{"},"}</P>
  </>,
  <>
    {"    "}
    <P>)</P>
  </>,
  <>
    {"    "}
    <Kw>return</Kw> res.<Fn>json</Fn>
    <P>()</P>
  </>,
]

/** Fade-in used to "type out" lines one after another. */
const lineEnter =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-1 motion-safe:duration-300 motion-safe:fill-mode-both"

function delay(ms: number): CSSProperties {
  return { animationDelay: `${ms}ms` }
}

/** Frosted dark surface for floating chips. */
const glass =
  "border border-white/10 bg-zinc-900/70 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_16px_40px_-16px_rgb(0_0_0/0.25)] ring-1 ring-white/5 backdrop-blur-xl"

export function CodePreview() {
  return (
    <div className="relative mx-auto max-w-5xl">
      {/* Floating chip: latency */}
      <div
        aria-hidden="true"
        className={cn(
          glass,
          "absolute -top-12 -left-8 z-10 hidden w-44 rounded-xl p-3 motion-safe:animate-float xl:block"
        )}
      >
        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
          <Zap className="size-3.5 text-sky-400" />
          Median latency
        </div>
        <p className="mt-1 font-display text-xl font-semibold tracking-tight text-zinc-50">
          84<span className="text-sm text-zinc-400">ms</span>
        </p>
        <div className="mt-2 flex h-6 items-end gap-0.5">
          {[40, 65, 35, 80, 55, 70, 45, 90, 60, 50, 75, 40].map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}%` }}
              className="flex-1 rounded-sm bg-linear-to-t from-sky-500/30 to-sky-500"
            />
          ))}
        </div>
      </div>

      {/* Floating chip: integration ready */}
      <div
        aria-hidden="true"
        className={cn(
          glass,
          "absolute -right-8 -bottom-7 z-10 hidden items-center gap-3 rounded-xl px-4 py-3 xl:flex"
        )}
      >
        <div className="flex size-8 items-center justify-center rounded-full bg-sky-500/10 text-sky-400 ring-1 ring-sky-500/30">
          <CheckCircle2 className="size-4" />
        </div>
        <div>
          <p className="text-xs font-medium text-zinc-100">Integration ready</p>
          <p className="text-[11px] text-zinc-400">Generated in 1.2s</p>
        </div>
      </div>

      {/* Product window */}
      <div
        role="img"
        aria-label="Preview of the API Finder workspace: a weather API request returning 200 OK alongside AI-generated Python integration code, with tabs for Go, Rust, Java, C++ and more."
        className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_60px_-20px_rgb(0_0_0/0.22)]"
      >
        {/* Window chrome */}
        <div className="flex items-center gap-3 border-b border-zinc-800 bg-zinc-900/60 px-4 py-3">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-zinc-700" />
            <span className="size-2.5 rounded-full bg-zinc-700" />
            <span className="size-2.5 rounded-full bg-zinc-700" />
          </div>
          <div className="mx-auto flex w-full max-w-sm items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-400">
            <Search className="size-3.5" />
            <span className="truncate">Search 10,000+ APIs…</span>
            <kbd className="ml-auto hidden rounded border border-zinc-800 px-1.5 font-display text-[10px] text-zinc-400 sm:inline">
              ⌘K
            </kbd>
          </div>
          <div className="hidden w-10.5 sm:block" />
        </div>

        <div className="grid grid-cols-1 text-left md:grid-cols-2 lg:grid-cols-[180px_minmax(0,1fr)_minmax(0,1fr)]">
          {/* Sidebar: Mobbin-style browsing */}
          <aside className="hidden border-r border-zinc-800 bg-zinc-900/40 p-3 lg:block">
            {sidebar.map((group) => (
              <div key={group.category} className="mb-4 last:mb-0">
                <p className="px-2 pb-1.5 font-display text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
                  {group.category}
                </p>
                <ul className="space-y-0.5">
                  {group.apis.map((api) => (
                    <li
                      key={api}
                      className={cn(
                        "flex items-center justify-between rounded-md px-2 py-1.5 text-xs",
                        api === activeApi
                          ? "bg-zinc-950 font-medium text-zinc-50 shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-zinc-800"
                          : "text-zinc-400"
                      )}
                    >
                      {api}
                      {api === activeApi && (
                        <span className="size-1.5 rounded-full bg-sky-500" />
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </aside>

          {/* Request + response */}
          <div className="min-w-0 border-zinc-800 md:border-r">
            <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
              <span className="rounded bg-sky-500/10 px-1.5 py-0.5 font-display text-[11px] font-semibold text-sky-300 ring-1 ring-sky-500/30">
                GET
              </span>
              <span className="truncate font-display text-xs text-zinc-200">
                api.weather.dev/v1/forecast
                <span className="text-zinc-400">?city=Lisbon</span>
              </span>
            </div>

            <div className="flex items-center justify-between px-4 pt-3">
              <div className="flex gap-3 text-[11px] text-zinc-400">
                <span className="border-b-2 border-sky-500 pb-1 font-medium text-zinc-50">
                  Response
                </span>
                <span className="pb-1">Headers</span>
                <span className="pb-1">Docs</span>
              </div>
              <span
                style={delay(900)}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 font-display text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-500/30 motion-safe:animate-in motion-safe:duration-300 motion-safe:fill-mode-both motion-safe:zoom-in-90 motion-safe:fade-in"
              >
                <span className="size-1.5 rounded-full bg-emerald-500" />
                200 OK · 84ms
              </span>
            </div>

            <pre className="overflow-x-auto px-4 pt-3 pb-5 font-display text-[11px] leading-5 sm:text-xs sm:leading-6">
              {responseLines.map((line, i) => (
                <div key={i} style={delay(1000 + i * 50)} className={lineEnter}>
                  {line}
                </div>
              ))}
            </pre>
          </div>

          {/* AI workspace */}
          <div className="min-w-0 border-t border-zinc-800 md:border-t-0">
            <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
              <Sparkles className="size-4 text-sky-400" />
              <span className="text-xs font-medium text-zinc-100">
                AI Workspace
              </span>
              <span className="ml-auto rounded border border-zinc-800 px-1.5 py-0.5 font-display text-[10px] text-zinc-400">
                context: weather.dev
              </span>
            </div>

            <div className="space-y-3 px-4 pt-3 pb-5">
              <div
                style={delay(1300)}
                className={cn(
                  lineEnter,
                  "ml-auto w-fit max-w-[90%] rounded-lg rounded-br-sm bg-blue-600 px-3 py-2 text-xs text-white"
                )}
              >
                Write a Python client for this endpoint
              </div>

              <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/50">
                {/* Language tabs: the same answer is available in any language */}
                <div className="flex scrollbar-none items-center gap-1 overflow-x-auto border-b border-zinc-800 bg-zinc-950 px-1.5 py-1.5">
                  {codeTabs.map((tab, i) => (
                    <span
                      key={tab}
                      className={cn(
                        "shrink-0 rounded px-2 py-0.5 font-display text-[10px]",
                        i === 0
                          ? "bg-sky-500/10 font-medium text-sky-300 ring-1 ring-sky-500/30"
                          : "text-zinc-400"
                      )}
                    >
                      {tab}
                    </span>
                  ))}
                  <span className="shrink-0 px-1.5 font-display text-[10px] text-zinc-400">
                    +{languages.length - codeTabs.length}
                  </span>
                </div>

                <pre className="overflow-x-auto p-3 font-display text-[11px] leading-5 text-zinc-200 sm:text-xs sm:leading-6">
                  {generatedLines.map((line, i) => (
                    <div
                      key={i}
                      style={delay(1700 + i * 110)}
                      className={lineEnter}
                    >
                      {line}
                      {i === generatedLines.length - 1 && (
                        <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 bg-sky-500 motion-safe:animate-caret-blink" />
                      )}
                    </div>
                  ))}
                </pre>
              </div>

              <div className="flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-400">
                Ask anything about this API…
                <CornerDownLeft className="ml-auto size-3.5" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
