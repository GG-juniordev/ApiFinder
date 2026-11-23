import { ArrowRight } from "lucide-react"

import { CtaLink } from "@/components/marketing/cta-link"
import { DiscoveryGrid } from "@/components/marketing/discovery-grid"
import { Reveal } from "@/components/marketing/reveal"
import { SectionHeading } from "@/components/marketing/section-heading"

export function Discovery() {
  return (
    <section
      id="explore"
      className="scroll-mt-16 border-b border-zinc-800 bg-zinc-950"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            index="01"
            eyebrow="Directory"
            title="Built for exploration."
            description="A dense, visual index of the APIs developers actually ship with. Compare auth, protocols, and endpoints at a glance, then dive in."
          />
          <Reveal className="shrink-0">
            <CtaLink href="/explore" variant="secondary">
              Browse the full directory
              <ArrowRight
                aria-hidden="true"
                className="size-4 motion-safe:transition-transform motion-safe:group-hover/cta:translate-x-0.5"
              />
            </CtaLink>
          </Reveal>
        </div>

        <Reveal className="mt-12">
          <DiscoveryGrid />
        </Reveal>
      </div>
    </section>
  )
}
