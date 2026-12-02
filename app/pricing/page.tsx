import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { ComparisonTable } from "@/components/pricing/comparison-table"
import { PricingFaq } from "@/components/pricing/pricing-faq"
import { PricingPlans } from "@/components/pricing/pricing-plans"
import { getUserPlan } from "@/lib/ai/plan"
import { getCurrentUser } from "@/lib/auth/dal"
import { CATALOG_SIZE_LABEL } from "@/lib/apis/constants"
import {
  AI_MODEL_LABELS,
  PLANS,
  PRO_DAILY_MESSAGES,
  priceFor,
  type BillingCycle,
} from "@/lib/pricing"
import { shareMetadata } from "@/lib/site"

const TITLE = "Pricing"
const PRO = PLANS.find((p) => p.id === "pro")!
const PRO_MONTHLY = priceFor(PRO, "monthly").perMonth
const PRO_YEARLY = priceFor(PRO, "yearly").perMonth
const DESCRIPTION = `Start free with Explorer: ${CATALOG_SIZE_LABEL} curated APIs, direct API key links and a daily AI allowance. Pro adds unlimited AI project chats and up to ${PRO_DAILY_MESSAGES} messages a day on Claude ${AI_MODEL_LABELS.paid} for $${PRO_MONTHLY}/month, or $${PRO_YEARLY}/month billed yearly.`

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMetadata({ path: "/pricing", title: TITLE, description: DESCRIPTION }),
}

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ billing?: string }>
}) {
  const [{ billing }, user] = await Promise.all([
    searchParams,
    getCurrentUser(), // cached: shared with the layout
  ])
  const cycle: BillingCycle = billing === "yearly" ? "yearly" : "monthly"
  const signedIn = Boolean(user)
  const currentPlan = user ? await getUserPlan() : null

  return (
    <div className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:px-6 sm:pt-20">
      <header className="mx-auto max-w-2xl text-center">
        <p className="font-display text-xs font-medium tracking-wider text-sky-600 uppercase dark:text-sky-400">
          Pricing
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Fair pricing for shipping faster
        </h1>
        <p className="mt-4 text-base text-pretty text-muted-foreground sm:text-lg">
          Start free and stay free as long as you like. Upgrade when the AI
          architect becomes part of your daily flow. Cancel anytime.
        </p>
      </header>

      <div className="mt-10">
        <PricingPlans initialCycle={cycle} signedIn={signedIn} currentPlan={currentPlan} />
      </div>

      <ComparisonTable />
      <PricingFaq />

      {/* Closing CTA */}
      <section className="mt-24 flex flex-col items-center gap-4 rounded-2xl border border-border bg-card px-6 py-12 text-center sm:flex-row sm:justify-between sm:px-10 sm:text-left">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">
            {signedIn ? "Keep exploring" : "Start exploring for free"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {signedIn
              ? "Browse the directory and generate integration code in any language."
              : "No credit card required. Upgrade whenever you're ready."}
          </p>
        </div>
        <Link
          href={signedIn ? "/explore" : "/signup"}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-sky-500 px-5 text-sm font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {signedIn ? "Back to Explore" : "Create a free account"}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </section>
    </div>
  )
}
