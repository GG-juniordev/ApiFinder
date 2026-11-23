import {
  ArrowRight,
  BarChart3,
  FileCode2,
  Megaphone,
  Search,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react"

import { ApiLogo } from "@/components/marketing/api-logo"
import { apiCatalog } from "@/lib/marketing/api-catalog"
import { CtaLink } from "@/components/marketing/cta-link"
import { Reveal } from "@/components/marketing/reveal"

const benefits: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: FileCode2,
    title: "List your API",
    description:
      "Get a polished directory page with auto-generated, interactive docs.",
  },
  {
    icon: Target,
    title: "Targeted placements",
    description: "Promote by category, language, and search intent.",
  },
  {
    icon: BarChart3,
    title: "Measure reach",
    description: "Track views, clicks, and integrations started.",
  },
]

/** Illustrative "your API, promoted in search" mock. Decorative only. */
function PromotedListingMock() {
  const organic = apiCatalog.filter((api) =>
    ["Stripe", "Plaid"].includes(api.name)
  )

  return (
    <div aria-hidden="true" className="relative">
      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_60px_-24px_rgb(0_0_0/0.25)]">
        {/* Search query */}
        <div className="flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/50 px-3 py-2 text-xs text-zinc-200">
          <Search className="size-3.5 text-zinc-400" />
          payments api for python
          <span className="ml-auto h-3.5 w-px bg-sky-500 motion-safe:animate-caret-blink" />
        </div>

        <ul className="mt-3 space-y-2">
          {/* Promoted result */}
          <li className="rounded-lg border-2 border-sky-500 bg-sky-500/10 p-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-display text-base font-bold text-white shadow-[0_1px_2px_rgb(0_0_0/0.12)]">
                Y
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-display text-sm font-semibold text-zinc-50">
                    Your API
                  </p>
                  <span className="rounded bg-sky-500/20 px-1.5 py-px text-[10px] font-semibold text-sky-300">
                    Sponsored
                  </span>
                </div>
                <p className="truncate text-xs text-zinc-400">
                  Payments · REST · Python SDK
                </p>
              </div>
              <span className="hidden rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white sm:inline">
                View docs
              </span>
            </div>
          </li>

          {/* Organic results */}
          {organic.map((api) => (
            <li
              key={api.name}
              className="flex items-center gap-3 rounded-lg border border-zinc-800 p-3 opacity-70"
            >
              <ApiLogo api={api} />
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-medium text-zinc-100">
                  {api.name}
                </p>
                <p className="truncate text-xs text-zinc-400">
                  {api.category} · {api.protocol} · {api.auth}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Floating analytics card */}
      <div className="relative mt-3 ml-auto w-48 rounded-xl border border-white/10 bg-zinc-950/70 p-3 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_16px_40px_-16px_rgb(0_0_0/0.3)] ring-1 ring-white/5 backdrop-blur-xl sm:absolute sm:-right-6 sm:-bottom-10 sm:mt-0 sm:motion-safe:animate-float">
        <p className="text-[11px] text-zinc-400">Developer reach</p>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-display text-xl font-semibold tracking-tight text-zinc-50">
            12.4k
          </span>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-400">
            <TrendingUp className="size-3" />
            38%
          </span>
        </div>
        <div className="mt-2 flex h-8 items-end gap-0.5">
          {[30, 38, 34, 46, 52, 48, 60, 66, 62, 74, 82, 90].map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}%` }}
              className="flex-1 rounded-sm bg-linear-to-t from-sky-500/30 to-sky-500"
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export function ApiCreators() {
  return (
    <section id="creators" className="scroll-mt-16 bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-2xl border border-sky-500/30 bg-linear-to-br from-sky-500/10 via-zinc-950 to-zinc-950 px-6 py-12 sm:px-10 sm:py-16 lg:px-14">
            {/* Subtle blueprint grid */}
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] mask-[radial-gradient(ellipse_80%_80%_at_100%_100%,black_20%,transparent_75%)] bg-size-[32px_32px]"
            />

            <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-2 lg:gap-12">
              <div>
                <p className="flex items-center gap-3 font-display text-xs font-medium tracking-wider text-zinc-400 uppercase">
                  <span className="text-sky-400">05</span>
                  <span aria-hidden="true" className="h-px w-8 bg-zinc-700" />
                  <span className="inline-flex items-center gap-1.5">
                    <Megaphone
                      aria-hidden="true"
                      className="size-3.5 text-sky-400"
                    />
                    Are you an API creator?
                  </span>
                </p>

                <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-balance text-zinc-50 sm:text-4xl">
                  Get your API in front of thousands of developers.
                </h2>

                <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-zinc-400 sm:text-lg">
                  Submit your API to our directory, boost your visibility, and
                  run targeted ads to reach developers exactly when they are
                  looking for solutions like yours.
                </p>

                <ul className="mt-8 space-y-4">
                  {benefits.map((benefit) => (
                    <li key={benefit.title} className="flex gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-950 text-sky-400 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
                        <benefit.icon aria-hidden="true" className="size-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-zinc-50">
                          {benefit.title}
                        </p>
                        <p className="text-sm text-zinc-400">
                          {benefit.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                <CtaLink
                  href="/submit"
                  variant="secondary"
                  size="lg"
                  className="mt-10 w-full sm:w-auto"
                >
                  Submit your API
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 motion-safe:transition-transform motion-safe:group-hover/cta:translate-x-0.5"
                  />
                </CtaLink>
              </div>

              <div className="sm:pb-10 lg:pb-0">
                <PromotedListingMock />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
