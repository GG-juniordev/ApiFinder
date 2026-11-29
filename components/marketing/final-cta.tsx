import { CtaLink } from "@/components/marketing/cta-link"
import { Reveal } from "@/components/marketing/reveal"

/** Quiet closing section: one sentence, two actions. */
export function FinalCta() {
  return (
    <section
      aria-labelledby="final-cta-title"
      className="border-t border-zinc-800/80"
    >
      <Reveal className="mx-auto flex max-w-6xl flex-col items-center px-4 py-24 text-center sm:px-6 sm:py-32">
        <h2
          id="final-cta-title"
          className="max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-balance text-zinc-50 sm:text-5xl sm:leading-[1.08]"
        >
          Pick your APIs today. Ship this week.
        </h2>
        <p className="mt-5 max-w-md text-base text-pretty text-zinc-400 sm:text-lg">
          Free to start, with no credit card. Upgrade when the AI Architect
          becomes part of how you build.
        </p>
        <div className="mt-10 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <CtaLink href="/signup" size="lg">
            Start exploring free
          </CtaLink>
          <CtaLink href="/pricing" variant="secondary" size="lg">
            Compare plans
          </CtaLink>
        </div>
      </Reveal>
    </section>
  )
}
