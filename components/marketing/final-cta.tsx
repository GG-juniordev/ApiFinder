import { Check } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { CtaLink } from "@/components/marketing/cta-link"
import { Reveal } from "@/components/marketing/reveal"
import { CATALOG_SIZE_LABEL, SHOWCASE_APIS } from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

/** The stack the hero's AI Architect picks; pinned "found" in the grid. */
const PICKED = new Set(["supabase", "resend", "stripe"])

const COLUMNS = 4
/**
 * The beam crosses the grid from -10% to 100% during the first 60% of a 6s
 * cycle (globals.css `scan-beam`); each tile lights when the beam's edge
 * reaches its column center.
 */
const SWEEP_SECONDS = 6 * 0.6
function tileDelay(column: number) {
  const center = (column + 0.5) / COLUMNS
  return (SWEEP_SECONDS * (center + 0.1)) / 1.1
}

/**
 * A search beam sweeping real catalog logos: the product ("find the right
 * APIs") as the closing visual. Pure CSS (transform/opacity), decorative,
 * and static for reduced motion, with the picked stack still highlighted.
 */
function LogoScan() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[26rem]">
      <div className="absolute -inset-10 -z-10 rounded-full bg-sky-500/20 blur-3xl" />
      <ul className="relative grid grid-cols-4 gap-2.5 sm:gap-3">
        {SHOWCASE_APIS.map((api, i) => {
          const picked = PICKED.has(api.slug)
          const column = i % COLUMNS
          return (
            <li
              key={api.slug}
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-xl ring-1 ring-white/10",
                picked ? "bg-sky-500/10 ring-sky-400/50" : "bg-white/[0.03]",
                i >= 12 && "max-sm:hidden"
              )}
            >
              {/* Resting state: dim and gray. */}
              <ApiLogo
                name={api.name}
                logoUrl={api.logoUrl}
                className={cn("size-[46%]", picked ? "opacity-100" : "opacity-30 grayscale")}
              />
              {/* Lit state: full color, flashed as the beam passes. */}
              {!picked && (
                <span
                  className="absolute inset-0 flex items-center justify-center rounded-xl bg-sky-400/[0.07] opacity-0 ring-1 ring-sky-400/40 motion-safe:animate-scan-tile"
                  style={{ animationDelay: `${tileDelay(column).toFixed(2)}s` }}
                >
                  <ApiLogo name={api.name} logoUrl={api.logoUrl} className="size-[46%]" />
                </span>
              )}
              {picked && (
                <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-sky-400 text-zinc-950 shadow-[0_0_0_3px_rgb(9_9_11)]">
                  <Check className="size-3" strokeWidth={3} />
                </span>
              )}
            </li>
          )
        })}
      </ul>

      {/* The beam: a full-width layer whose left edge carries the line. */}
      <div className="pointer-events-none absolute inset-y-[-6%] left-0 w-full opacity-0 motion-safe:animate-scan-beam motion-reduce:hidden">
        <div className="h-full w-px bg-linear-to-b from-transparent via-sky-300 to-transparent shadow-[0_0_24px_4px_rgb(56_189_248/0.45)]" />
      </div>
    </div>
  )
}

/**
 * The page's one dark band: copy and actions on the left, the catalog being
 * searched on the right. Dark in both themes, so it uses zinc/white classes,
 * which the `.marketing` dark-mode palette remap leaves alone.
 */
export function FinalCta() {
  return (
    <section aria-labelledby="final-cta-title" className="px-4 pb-24 sm:px-6 sm:pb-32">
      <Reveal className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl bg-zinc-950 ring-1 ring-black/5 dark:ring-white/10">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.045)_1px,transparent_1px)] mask-[radial-gradient(ellipse_80%_90%_at_75%_50%,black,transparent)] bg-size-[44px_44px]"
        />
        <div className="grid items-center gap-14 px-6 py-14 sm:px-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-16 lg:py-20">
          <div className="max-w-lg">
            <h2
              id="final-cta-title"
              className="font-display text-[1.875rem] leading-[1.1] font-semibold tracking-[-0.04em] text-balance text-white sm:text-[2.75rem] sm:leading-[1.05]"
            >
              Pick your APIs today. Ship this week.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-pretty text-zinc-400 sm:text-lg">
              Search {CATALOG_SIZE_LABEL} APIs, grab keys in one click, and hand your coding agent
              the skills to use every one of them.
            </p>
            <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <CtaLink href="/explore" size="lg" className="focus-visible:ring-offset-zinc-950">
                Start Exploring Free
              </CtaLink>
              <CtaLink href="/pricing" variant="outlineInverse" size="lg">
                Compare plans
              </CtaLink>
            </div>
            <p className="mt-5 text-[13px] text-zinc-500">
              Free forever tier · No credit card required
            </p>
          </div>

          <LogoScan />
        </div>
      </Reveal>
    </section>
  )
}
