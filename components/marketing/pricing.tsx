import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"

import { CtaLink } from "@/components/marketing/cta-link"
import { Reveal } from "@/components/marketing/reveal"
import { SectionHeading } from "@/components/marketing/section-heading"
import { PLANS, planHref } from "@/lib/pricing"
import { cn } from "@/lib/utils"

/** Landing summary of the shared plans (monthly prices); full details on /pricing. */
const tiers = PLANS.map((plan) => ({
  name: plan.name,
  price: "$" + plan.monthlyPrice,
  period: plan.monthlyPrice === 0 ? "forever" : "/month",
  description: plan.description,
  features: plan.features,
  cta: plan.guestCta,
  href: planHref(plan, "monthly", false),
  highlighted: plan.highlighted,
}))

type Tier = (typeof tiers)[number]

function TierCard({ tier }: { tier: Tier }) {
  return (
    <div
      className={cn(
        "relative flex h-full flex-col rounded-xl bg-zinc-950 p-6 sm:p-8",
        tier.highlighted
          ? "border-2 border-sky-500 shadow-[0_1px_2px_rgb(0_0_0/0.04)]"
          : "border border-zinc-800 shadow-[0_1px_2px_rgb(0_0_0/0.04)]"
      )}
    >
      {tier.highlighted && (
        <span className="absolute -top-3 left-6 rounded-full bg-sky-500 px-3 py-1 text-xs font-semibold text-zinc-950 sm:left-8">
          Most popular
        </span>
      )}

      <h3
        className={cn(
          "font-display text-sm font-semibold tracking-wide uppercase",
          tier.highlighted ? "text-sky-400" : "text-zinc-300"
        )}
      >
        {tier.name}
      </h3>

      <p className="mt-5 flex items-baseline gap-1.5">
        <span className="font-display text-5xl font-semibold tracking-tighter text-zinc-50 tabular-nums">
          {tier.price}
        </span>
        <span className="text-sm text-zinc-400">{tier.period}</span>
      </p>

      <p className="mt-3 text-sm leading-relaxed text-zinc-400">
        {tier.description}
      </p>

      <ul className="mt-8 flex-1 space-y-3 border-t border-zinc-800 pt-6 text-sm">
        {tier.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3 text-zinc-300">
            <Check
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-sky-400"
            />
            {feature}
          </li>
        ))}
      </ul>

      <CtaLink
        href={tier.href}
        variant={tier.highlighted ? "primary" : "secondary"}
        size="lg"
        className="mt-10 w-full"
      >
        {tier.cta}
      </CtaLink>
    </div>
  )
}

export function Pricing() {
  return (
    <section
      id="pricing"
      className="scroll-mt-16 border-b border-zinc-800 bg-zinc-950"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeading
          index="03"
          eyebrow="Pricing"
          title="Simple, transparent pricing"
          description="Start free. Upgrade when the AI workspace becomes part of your daily flow. Cancel anytime."
        />

        <div className="mt-14 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3 md:gap-4 lg:gap-6">
          {tiers.map((tier, i) => (
            <Reveal key={tier.name} delay={i * 60} className="h-full">
              <TierCard tier={tier} />
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-10 flex justify-center">
          <Link
            href="/pricing"
            className="group inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-zinc-300 underline-offset-4 outline-none hover:text-zinc-50 hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            Compare all plans and features
            <ArrowRight
              aria-hidden="true"
              className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
            />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
