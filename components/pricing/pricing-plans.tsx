"use client"

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Check } from "lucide-react"

import {
  PLANS,
  YEARLY_DISCOUNT,
  planHref,
  priceFor,
  type BillingCycle,
  type Plan,
} from "@/lib/pricing"
import { cn } from "@/lib/utils"

const CYCLES: { value: BillingCycle; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
]

export function PricingPlans({
  initialCycle,
  signedIn,
}: {
  initialCycle: BillingCycle
  signedIn: boolean
}) {
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle)

  function changeCycle(next: BillingCycle) {
    setCycle(next)
    // Keep the URL shareable (/pricing?billing=yearly) without a server round trip.
    const url = new URL(window.location.href)
    if (next === "yearly") url.searchParams.set("billing", "yearly")
    else url.searchParams.delete("billing")
    window.history.replaceState(null, "", url)
  }

  return (
    <div>
      {/* Billing toggle */}
      <div className="flex flex-col items-center gap-3">
        <div
          role="radiogroup"
          aria-label="Billing cycle"
          className="flex items-center rounded-full border border-border bg-muted/50 p-1"
        >
          {CYCLES.map(({ value, label }) => {
            const selected = cycle === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => changeCycle(value)}
                className={cn(
                  "relative flex h-9 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  selected
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="billing-pill"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    className="absolute inset-0 rounded-full bg-background shadow-[0_1px_2px_rgb(0_0_0/0.12),0_0_0_1px_rgb(127_127_127/0.12)]"
                  />
                )}
                <span className="relative">{label}</span>
                {value === "yearly" && (
                  <span className="relative rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                    Save {YEARLY_DISCOUNT * 100}%
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Plans */}
      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            cycle={cycle}
            signedIn={signedIn}
          />
        ))}
      </div>
    </div>
  )
}

function PlanCard({
  plan,
  cycle,
  signedIn,
}: {
  plan: Plan
  cycle: BillingCycle
  signedIn: boolean
}) {
  const reduceMotion = useReducedMotion()
  const { perMonth, billedYearly } = priceFor(plan, cycle)
  const isFree = plan.monthlyPrice === 0
  const isCurrent = signedIn && isFree

  return (
    <article
      className={cn(
        "relative flex flex-col rounded-2xl border bg-card p-6 sm:p-8",
        plan.highlighted
          ? "border-sky-500 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-16px_rgb(0_0_0/0.3)] ring-1 ring-sky-500"
          : "border-border shadow-[0_1px_2px_rgb(0_0_0/0.04)]"
      )}
    >
      {plan.highlighted && (
        <span className="absolute -top-3 left-6 rounded-full bg-sky-500 px-3 py-1 text-xs font-semibold text-zinc-950 sm:left-8">
          Most popular
        </span>
      )}

      <h2
        className={cn(
          "font-display text-sm font-semibold tracking-wide uppercase",
          plan.highlighted
            ? "text-sky-600 dark:text-sky-400"
            : "text-muted-foreground"
        )}
      >
        {plan.name}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">{plan.description}</p>

      {/* Price */}
      <div className="mt-6 flex items-baseline gap-1.5">
        <span className="relative inline-flex overflow-hidden font-display text-5xl font-semibold tracking-tighter tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={perMonth}
              initial={reduceMotion ? false : { y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduceMotion ? undefined : { y: -24, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
            >
              ${perMonth}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="text-sm text-muted-foreground">
          {isFree ? "forever" : "/ month"}
        </span>
      </div>
      <p className="mt-1 h-5 text-xs text-muted-foreground">
        {isFree
          ? "No credit card required"
          : cycle === "yearly"
            ? `Billed $${billedYearly} yearly`
            : "Billed monthly"}
      </p>

      {/* CTA */}
      {isCurrent ? (
        <span className="mt-6 flex h-11 items-center justify-center rounded-lg border border-border text-sm font-medium text-muted-foreground">
          {plan.memberCta}
        </span>
      ) : (
        <Link
          href={planHref(plan, cycle, signedIn)}
          className={cn(
            "mt-6 flex h-11 items-center justify-center rounded-lg text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            plan.highlighted
              ? "bg-sky-500 text-zinc-950 hover:bg-sky-400"
              : "border border-border bg-background hover:bg-muted"
          )}
        >
          {signedIn ? plan.memberCta : plan.guestCta}
        </Link>
      )}

      {/* Features */}
      <ul className="mt-8 space-y-3 border-t border-border pt-6 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3">
            <Check
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-sky-500"
            />
            {feature}
          </li>
        ))}
      </ul>
    </article>
  )
}
