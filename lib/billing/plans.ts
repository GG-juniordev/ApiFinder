import type { BillingCycle, PlanId } from "@/lib/pricing"

/** Plans sold through Stripe (Explorer is free and has no price). */
export type PaidPlanId = Exclude<PlanId, "explorer">

export const PAID_PLANS: readonly PaidPlanId[] = ["pro", "team"]
const CYCLES: readonly BillingCycle[] = ["monthly", "yearly"]

export function isPaidPlan(value: unknown): value is PaidPlanId {
  return PAID_PLANS.includes(value as PaidPlanId)
}

export function isBillingCycle(value: unknown): value is BillingCycle {
  return CYCLES.includes(value as BillingCycle)
}

/**
 * Stripe price lookup key for a plan and cycle, e.g. `apifinder_pro_yearly`.
 * Prices are found by lookup key rather than by id, so the same code works
 * in test and live mode. `scripts/stripe-setup.mjs` creates them.
 */
export function lookupKey(plan: PaidPlanId, cycle: BillingCycle) {
  return `apifinder_${plan}_${cycle}`
}

/** Reverse of `lookupKey`; null for prices this app doesn't sell. */
export function parseLookupKey(
  key: string | null | undefined
): { plan: PaidPlanId; cycle: BillingCycle } | null {
  const match = /^apifinder_([a-z]+)_([a-z]+)$/.exec(key ?? "")
  if (!match || !isPaidPlan(match[1]) || !isBillingCycle(match[2])) return null
  return { plan: match[1], cycle: match[2] }
}

/** `/checkout?plan=pro&billing=monthly` */
export function checkoutPath(plan: PaidPlanId, cycle: BillingCycle) {
  return `/checkout?plan=${plan}&billing=${cycle}`
}
