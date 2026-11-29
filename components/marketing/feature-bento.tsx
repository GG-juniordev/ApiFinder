import type { ReactNode } from "react"

import {
  AgentPromptCard,
  ArchitectCard,
  DirectoryCard,
  GetKeyCard,
} from "@/components/marketing/bento-cards"
import { Reveal } from "@/components/marketing/reveal"
import { SectionHeading } from "@/components/marketing/section-heading"
import { cn } from "@/lib/utils"

function Cell({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <article className={cn("flex flex-col bg-zinc-950", className)}>
      {children}
    </article>
  )
}

/**
 * The product's four core capabilities as one grid with shared hairlines
 * (cells sit on a 1px zinc-800 gap). Each cell is a working preview.
 */
export function FeatureBento() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="scroll-mt-16 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          title="Everything between “which API?” and a running stack"
          description="Each panel below is a working preview of the product. Try the filters."
          titleId="features-title"
        />

        <Reveal className="mt-14">
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-800 lg:grid-cols-6">
            <Cell className="lg:col-span-4">
              <DirectoryCard />
            </Cell>
            <Cell className="lg:col-span-2">
              <GetKeyCard />
            </Cell>
            <Cell className="lg:col-span-3">
              <ArchitectCard />
            </Cell>
            <Cell className="lg:col-span-3">
              <AgentPromptCard />
            </Cell>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
