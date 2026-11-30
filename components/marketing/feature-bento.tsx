import {
  ArchitectCard,
  DirectoryCard,
  GetKeyCard,
  SkillsBundleCard,
} from "@/components/marketing/bento-cards"
import { Reveal } from "@/components/marketing/reveal"
import { SpotlightCell } from "@/components/marketing/spotlight-cell"
import { SectionHeading } from "@/components/marketing/section-heading"

/** A bento cell: white panel with a pointer-following spotlight. */
const Cell = SpotlightCell

/**
 * The product's four core capabilities as one grid with shared hairlines
 * (cells sit on a 1px slate-200 gap). Each cell is a working preview.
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
          title="From “which API?” to a configured repo"
          description="Four parts of one workflow. Each panel is a working preview: try the filters."
          titleId="features-title"
        />

        <Reveal className="mt-14">
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-200/80 shadow-[0_1px_2px_rgb(15_23_42/0.04)] lg:grid-cols-6">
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
              <SkillsBundleCard />
            </Cell>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
