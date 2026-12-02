"use client"

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { PlanFeatures } from "@/components/pricing/plan-features"
import {
  PLANS,
  YEARLY_DISCOUNT,
  planHref,
  priceFor,
  type BillingCycle,
  type Plan,
  type PlanId,
} from "@/lib/pricing"
import { cn } from "@/lib/utils"

const CYCLES: { value: BillingCycle; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
]

export function PricingPlans({
  initialCycle,
  signedIn,
  currentPlan,
}: {
  initialCycle: BillingCycle
  signedIn: boolean
  /** The signed-in user's plan (null for visitors). */
  currentPlan: PlanId | null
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
      <div className="flex justify-center">
        <div
          role="radiogroup"
          aria-label="Billing cycle"
          className="flex items-center rounded-full border border-border bg-muted/40 p-1"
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
                  "relative flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:px-5",
                  selected
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="billing-pill"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    className="absolute inset-0 rounded-full bg-background shadow-[0_1px_2px_rgb(0_0_0/0.12),0_0_0_1px_rgb(127_127_127/0.14)]"
                  />
                )}
                <span className="relative">{label}</span>
                {value === "yearly" && (
                  <span className="relative rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-700 tabular-nums dark:text-sky-300">
                    Save {YEARLY_DISCOUNT * 100}%
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Plans */}
      <div className="mx-auto mt-12 grid max-w-xl grid-cols-1 gap-5 lg:max-w-none lg:grid-cols-3 lg:gap-6">
        {PLANS.map((plan, index) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            index={index}
            cycle={cycle}
            signedIn={signedIn}
            currentPlan={currentPlan}
          />
        ))}
      </div>

      {/* Prices are tax-exclusive; Stripe (merchant of record) adds tax. */}
      <p className="mx-auto mt-6 max-w-2xl text-center text-xs text-pretty text-muted-foreground">
        Prices are in USD and exclude VAT and sales tax, which are calculated
        at checkout from your location. Paid plans renew automatically until
        you cancel.
      </p>
    </div>
  )
}

function PlanCard({
  plan,
  index,
  cycle,
  signedIn,
  currentPlan,
}: {
  plan: Plan
  index: number
  cycle: BillingCycle
  signedIn: boolean
  currentPlan: PlanId | null
}) {
  const reduceMotion = useReducedMotion()
  const { perMonth, billedYearly } = priceFor(plan, cycle)
  const isFree = plan.monthlyPrice === 0
  const discounted = cycle === "yearly" && !isFree
  const isCurrent = signedIn && plan.id === (currentPlan ?? "explorer")
  const onPaidPlan =
    signedIn && currentPlan !== null && currentPlan !== "explorer"
  // Subscribers switch paid plans in place on /checkout (prorated); going
  // back to free is a cancellation in the billing portal.
  const href = onPaidPlan
    ? isFree
      ? "/settings?tab=billing"
      : planHref(plan, cycle, true)
    : planHref(plan, cycle, signedIn)
  const label = !signedIn
    ? plan.guestCta
    : onPaidPlan
      ? isFree
        ? "Manage billing"
        : plan.id === "team" && currentPlan === "pro"
          ? "Upgrade to Team"
          : `Switch to ${plan.name}`
      : plan.memberCta

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn(
        "relative isolate flex flex-col rounded-2xl border bg-card p-6 sm:p-7",
        plan.highlighted
          ? "border-sky-500/70 shadow-[0_0_0_1px_rgb(14_165_233/0.25),0_20px_50px_-24px_rgb(14_165_233/0.55)]"
          : "border-border"
      )}
    >
      {/* Soft brand glow behind the highlighted plan */}
      {plan.highlighted && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-2xl"
        >
          <div className="absolute -top-24 left-1/2 h-48 w-[120%] -translate-x-1/2 rounded-full bg-sky-500/15 blur-3xl" />
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <h2
          className={cn(
            "font-display text-sm font-semibold tracking-wide uppercase",
            plan.highlighted
              ? "text-sky-600 dark:text-sky-400"
              : "text-foreground"
          )}
        >
          {plan.name}
        </h2>
        {plan.badge && (
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
              plan.highlighted
                ? "bg-sky-500 text-zinc-950"
                : "border border-border text-muted-foreground"
            )}
          >
            {plan.badge}
          </span>
        )}
      </div>
      <p className="mt-2 min-h-10 text-sm text-muted-foreground">
        {plan.description}
      </p>

      {/* Price */}
      <div className="mt-6 flex items-baseline gap-2">
        <AnimatePresence initial={false}>
          {discounted && (
            <motion.span
              key="list"
              initial={reduceMotion ? false : { opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={reduceMotion ? undefined : { opacity: 0, width: 0 }}
              className="overflow-hidden font-display text-2xl font-medium text-muted-foreground tabular-nums line-through decoration-1"
            >
              ${plan.monthlyPrice}
            </motion.span>
          )}
        </AnimatePresence>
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
      <p className="mt-1 h-5 text-xs text-muted-foreground tabular-nums">
        {isFree
          ? "No credit card required"
          : cycle === "yearly"
            ? `Billed $${billedYearly} yearly, plus tax`
            : "Billed monthly, plus tax"}
      </p>

      {/* CTA */}
      {isCurrent ? (
        <span className="mt-6 flex h-10 items-center justify-center rounded-lg border border-border text-sm font-medium text-muted-foreground">
          Current plan
        </span>
      ) : (
        <Link
          href={href}
          className={cn(
            "mt-6 flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            plan.highlighted
              ? "bg-sky-500 text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] hover:bg-sky-400"
              : "border border-border bg-background hover:bg-muted"
          )}
        >
          {label}
        </Link>
      )}

      {/* Features */}
      <div className="mt-7 border-t border-border pt-6">
        {plan.id !== "explorer" && (
          <p className="mb-4 font-display text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            {plan.id === "pro"
              ? "Everything in Explorer, plus"
              : "Built for teams"}
          </p>
        )}
        <PlanFeatures features={plan.features} />
      </div>
    </motion.article>
  )
}
