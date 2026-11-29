import Stripe from "stripe"

import { lookupKey, type PaidPlanId } from "@/lib/billing/plans"
import { PLANS, priceFor, type BillingCycle } from "@/lib/pricing"

let client: Stripe | null = null

/** Lazily created so builds and pages that never bill don't need the key. */
export function getStripe() {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set.")
    client = new Stripe(key, { appInfo: { name: "API Finder" } })
  }
  return client
}

/** Expected charge in cents for a plan and cycle, from lib/pricing.ts. */
export function expectedAmount(plan: PaidPlanId, cycle: BillingCycle) {
  const details = PLANS.find((p) => p.id === plan)!
  const { perMonth, billedYearly } = priceFor(details, cycle)
  return (cycle === "yearly" ? billedYearly : perMonth) * 100
}

const priceCache = new Map<string, string>()

/**
 * The active Stripe price for a plan and cycle. Throws if it's missing, or if
 * its amount differs from what the pricing page shows, so customers are never
 * charged a price they weren't quoted.
 */
export async function resolvePriceId(plan: PaidPlanId, cycle: BillingCycle) {
  const key = lookupKey(plan, cycle)
  const cached = priceCache.get(key)
  if (cached) return cached

  const { data } = await getStripe().prices.list({
    lookup_keys: [key],
    active: true,
    limit: 1,
  })
  const price = data[0]
  if (!price) throw new Error(`No active Stripe price with lookup key "${key}".`)

  const expected = expectedAmount(plan, cycle)
  const interval = cycle === "yearly" ? "year" : "month"
  if (
    price.unit_amount !== expected ||
    price.currency !== "usd" ||
    price.recurring?.interval !== interval
  ) {
    throw new Error(
      `Stripe price "${key}" (${price.unit_amount} ${price.currency}/${price.recurring?.interval}) ` +
        `doesn't match lib/pricing.ts (${expected} usd/${interval}).`
    )
  }

  priceCache.set(key, price.id)
  return price.id
}

/** Absolute site origin for Stripe return URLs. */
export function siteOrigin(fallback: string) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "")
  return configured || fallback
}
