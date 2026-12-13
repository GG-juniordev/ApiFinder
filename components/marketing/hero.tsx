import { Fragment } from "react"

import { CtaLink } from "@/components/marketing/cta-link"
import { HeroPreview } from "@/components/marketing/hero-preview"
import { HeroStage } from "@/components/marketing/hero-stage"
import { CATALOG_SIZE_LABEL } from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

/**
 * One orchestrated entrance, all CSS so it runs before hydration: the
 * headline's words rise out of their masks, the copy fades up, then the
 * product preview (which straightens on scroll and plays the product's flow
 * once). Nothing else above the fold moves on its own.
 */
const enter =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-700 motion-safe:fill-mode-both"

/** Two sentences, set on their own lines from `sm`; each word rises in turn. */
const HEADLINE = [
  ["Find", "the", "right", "APIs."],
  ["Ship", "your", "stack", "in", "minutes."],
]

export function Hero() {
  let wordIndex = 0
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      {/* Blueprint grid, fading out from the top: the directory's "graph paper". */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(226_232_240/0.7)_1px,transparent_1px),linear-gradient(to_bottom,rgb(226_232_240/0.7)_1px,transparent_1px)] mask-[radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)] bg-size-[44px_44px] dark:bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)]"
      />
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24 sm:pb-28">
        <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
          <p
            className={cn(
              enter,
              "inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-[13px] text-slate-600 shadow-[0_1px_2px_rgb(15_23_42/0.04)] dark:bg-card"
            )}
          >
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-sky-500" />
            {/* Shorter on phones, so it fits instead of truncating mid-word. */}
            <span className="truncate">
              <span className="max-sm:hidden">API Finder · The Developer </span>
              <span className="sm:hidden">The </span>
              API Directory & AI Stack Architect
            </span>
          </p>

          <h1
            id="hero-title"
            className="mt-7 font-display text-[2.125rem] leading-[1.08] font-semibold tracking-[-0.045em] text-balance text-slate-950 sm:text-[3.25rem] lg:text-[3.875rem]"
          >
            {HEADLINE.map((line, l) => (
              <span key={l} className="sm:block">
                {line.map((word) => {
                  const order = wordIndex++
                  return (
                    <Fragment key={word}>
                      {/* Each word's own mask; the space stays outside so wrapping is natural. */}
                      <span className="-mb-[0.14em] inline-block overflow-hidden pb-[0.14em] align-bottom">
                        <span
                          className="inline-block motion-safe:animate-word-rise"
                          style={{ animationDelay: `${80 + order * 45}ms` }}
                        >
                          {word}
                        </span>
                      </span>{" "}
                    </Fragment>
                  )
                })}
                {/* The caret ends the last line (inside it, so it never wraps alone). */}
                {l === HEADLINE.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="inline-block h-[0.82em] w-[0.09em] translate-y-[0.08em] bg-sky-500 motion-safe:animate-caret"
                  />
                )}
              </span>
            ))}
          </h1>

          <p
            className={cn(
              enter,
              "mt-6 max-w-2xl text-base leading-relaxed text-pretty text-slate-600 delay-150 sm:text-lg"
            )}
          >
            Compare {CATALOG_SIZE_LABEL} curated REST, GraphQL and WebSocket APIs, jump straight to
            each provider&apos;s API key page, and export ready-to-use MCP configs and Agent Skills
            for Cursor and Claude Code.
          </p>

          <div
            className={cn(
              enter,
              "mt-9 flex w-full flex-col items-stretch gap-3 delay-200 sm:w-auto sm:flex-row sm:items-center"
            )}
          >
            <CtaLink href="/explore" size="lg">
              Start Exploring Free
            </CtaLink>
            <CtaLink href={`/signup?next=${encodeURIComponent("/ai")}`} variant="secondary" size="lg">
              Launch AI Architect
            </CtaLink>
          </div>
          <p className={cn(enter, "mt-4 text-[13px] text-slate-500 delay-200")}>
            Free forever tier · No credit card required
          </p>
        </div>

        <div className={cn(enter, "relative mt-14 delay-300 motion-safe:animation-duration-1000 sm:mt-20")}>
          <div
            aria-hidden="true"
            className="absolute inset-x-[8%] -top-10 -z-10 h-64 rounded-full bg-sky-200/50 blur-3xl"
          />
          <HeroStage>
            <HeroPreview />
          </HeroStage>
        </div>
      </div>
    </section>
  )
}
