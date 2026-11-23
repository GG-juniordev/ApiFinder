import Link from "next/link"
import { ArrowRight, Search } from "lucide-react"

import { CodePreview } from "@/components/marketing/code-preview"
import { ctaClasses } from "@/components/marketing/cta-link"
import { LanguageBadges } from "@/components/marketing/languages"
import { cn } from "@/lib/utils"

/** Shared entrance animation for hero elements; pair with a `delay-*` class. */
const enter =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500 motion-safe:fill-mode-both"

const popularSearches = ["Stripe", "OpenAI", "Supabase", "Twilio", "Mapbox"]

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden border-b border-zinc-800">
      {/* Blueprint grid, fading out from the top */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.06)_1px,transparent_1px)] mask-[radial-gradient(ellipse_70%_60%_at_50%_0%,black_35%,transparent_100%)] bg-size-[48px_48px]"
      />

      <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <p
            className={cn(
              enter,
              "inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/70 py-1 pr-3 pl-1 text-xs text-zinc-300 shadow-[0_1px_2px_rgb(0_0_0/0.05)] backdrop-blur"
            )}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-2 py-0.5 font-display font-medium text-sky-300 ring-1 ring-sky-500/30">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full rounded-full bg-sky-500 opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex size-1.5 rounded-full bg-sky-500" />
              </span>
              New
            </span>
            10,000+ endpoints, indexed and searchable
          </p>

          <h1
            className={cn(
              enter,
              "mt-7 font-display text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.045em] text-balance text-zinc-50 delay-75 sm:text-6xl lg:text-[4rem]"
            )}
          >
            Discover and integrate APIs,{" "}
            <span className="text-sky-400">at the speed of thought.</span>
          </h1>

          <p
            className={cn(
              enter,
              "mt-6 max-w-2xl text-base leading-relaxed text-pretty text-zinc-400 delay-150 sm:text-lg"
            )}
          >
            The API directory for every developer, whatever your stack. Browse
            thousands of endpoints, read dynamic documentation, and let our
            context-aware AI write your integration code instantly, in Python,
            Go, Rust, Java, C++, TypeScript, and more.
          </p>

          {/* Search is the primary call to action */}
          <form
            role="search"
            action="/explore"
            method="get"
            className={cn(enter, "mt-10 w-full max-w-2xl delay-200")}
          >
            <label htmlFor="hero-search" className="sr-only">
              Search APIs
            </label>
            <div className="flex flex-col gap-2 rounded-xl border border-zinc-700 bg-zinc-950 p-2 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(0_0_0/0.35)] transition-[border-color,box-shadow] duration-200 focus-within:border-sky-400/60 focus-within:ring-4 focus-within:ring-sky-500/20 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-3 px-2">
                <Search
                  aria-hidden="true"
                  className="size-5 shrink-0 text-zinc-500"
                />
                <input
                  id="hero-search"
                  name="q"
                  type="search"
                  autoComplete="off"
                  placeholder="Payments, LLMs, maps, auth…"
                  className="h-11 w-full min-w-0 bg-transparent text-base text-zinc-50 outline-none placeholder:text-zinc-400"
                />
              </div>
              <button
                type="submit"
                className={cn(ctaClasses({ size: "lg" }), "w-full sm:w-auto")}
              >
                Start Exploring
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 motion-safe:transition-transform motion-safe:group-hover/cta:translate-x-0.5"
                />
              </button>
            </div>
          </form>

          <div
            className={cn(
              enter,
              "mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-sm delay-300"
            )}
          >
            <span className="text-zinc-400">Popular:</span>
            {popularSearches.map((query) => (
              <Link
                key={query}
                href={`/explore?q=${encodeURIComponent(query.toLowerCase())}`}
                className="rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-zinc-300 transition-colors outline-none hover:border-sky-500/40 hover:text-sky-300 focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                {query}
              </Link>
            ))}
            <span
              aria-hidden="true"
              className="mx-1 hidden h-4 w-px bg-zinc-700 sm:block"
            />
            <Link
              href="/pricing"
              className="group inline-flex items-center gap-1 rounded-md px-1 font-medium text-zinc-100 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              View Pricing
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <div
            className={cn(
              enter,
              "mt-10 flex flex-col items-center gap-3 delay-500"
            )}
          >
            <p className="font-display text-[11px] font-medium tracking-wider text-zinc-400 uppercase">
              Integration code in any language
            </p>
            <LanguageBadges limit={8} className="justify-center" />
          </div>
        </div>

        <div
          className={cn(
            enter,
            "mt-16 delay-700 motion-safe:animation-duration-700 sm:mt-20"
          )}
        >
          <CodePreview />
        </div>
      </div>
    </section>
  )
}
