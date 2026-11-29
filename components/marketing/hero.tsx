import { CtaLink } from "@/components/marketing/cta-link"
import { HeroPreview } from "@/components/marketing/hero-preview"
import { CATALOG_SIZE_LABEL } from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

/**
 * One orchestrated entrance (CSS, so the headline paints before JS):
 * copy first, then the product preview. Nothing else on the page moves
 * unless the visitor interacts with it.
 */
const enter =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-700 motion-safe:fill-mode-both"

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 pt-20 pb-20 sm:px-6 sm:pt-28 sm:pb-28">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p
            className={cn(
              enter,
              "rounded-full border border-zinc-800 px-3 py-1 text-[13px] text-zinc-400"
            )}
          >
            The API directory with a built-in AI architect
          </p>

          <h1
            className={cn(
              enter,
              "mt-6 text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance text-zinc-50 delay-75 sm:text-6xl lg:text-[4rem]"
            )}
          >
            Find the right APIs. Ship your stack in minutes.
          </h1>

          <p
            className={cn(
              enter,
              "mt-6 max-w-xl text-base leading-relaxed text-pretty text-zinc-400 delay-150 sm:text-lg"
            )}
          >
            Browse {CATALOG_SIZE_LABEL} curated APIs, get keys in one click, and
            let Claude recommend a stack that fits your language and package
            manager.
          </p>

          <div
            className={cn(
              enter,
              "mt-10 flex w-full flex-col items-stretch gap-3 delay-200 sm:w-auto sm:flex-row sm:items-center"
            )}
          >
            <CtaLink href="/signup" size="lg">
              Start exploring free
            </CtaLink>
            <CtaLink
              href={`/signup?next=${encodeURIComponent("/ai")}`}
              variant="secondary"
              size="lg"
            >
              Try the AI Architect
            </CtaLink>
          </div>
          <p className={cn(enter, "mt-4 text-[13px] text-zinc-500 delay-200")}>
            Free forever. No credit card required.
          </p>
        </div>

        <div
          className={cn(
            enter,
            "mt-16 delay-300 motion-safe:animation-duration-1000 sm:mt-20"
          )}
        >
          <HeroPreview />
        </div>
      </div>
    </section>
  )
}
