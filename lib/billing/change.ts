import type Stripe from "stripe"

import { parseLookupKey, type PaidPlanId } from "@/lib/billing/plans"
import { getStripeSubscriptionId } from "@/lib/billing/queries"
import { getStripe, resolvePriceId } from "@/lib/billing/stripe"
import type { BillingCycle } from "@/lib/pricing"

/**
 * Switching an existing subscription to another plan or billing period
 * (Pro → Team, monthly → yearly…) without going through Checkout again.
 *
 * Changes use `proration_behavior: "always_invoice"`: Stripe immediately
 * bills (or credits) only the difference for the rest of the period, so the
 * preview's `amount_due` is exactly what's charged today, tax included.
 */

export const PRORATION = "always_invoice" as const

/** Statuses a subscription can be switched from. */
const SWITCHABLE = new Set<Stripe.Subscription.Status>(["active", "trialing"])

export type CurrentSubscription = {
  subscription: Stripe.Subscription
  item: Stripe.SubscriptionItem
  plan: PaidPlanId
  cycle: BillingCycle
}

/** The caller's switchable subscription, or a reason it can't be switched. */
export async function getCurrentSubscription(): Promise<
  CurrentSubscription | { error: string }
> {
  const id = await getStripeSubscriptionId()
  if (!id) return { error: "You don't have an active subscription." }
  const subscription = await getStripe().subscriptions.retrieve(id)
  const item = subscription.items.data[0]
  const parsed = parseLookupKey(item?.price.lookup_key)
  if (!item || !parsed) {
    return {
      error: "Your subscription can't be changed here. Contact support.",
    }
  }
  if (!SWITCHABLE.has(subscription.status)) {
    return {
      error:
        subscription.status === "past_due"
          ? "Your last payment didn't go through. Update your card in the billing portal first."
          : "Your subscription isn't active.",
    }
  }
  return { subscription, item, ...parsed }
}

export type PlanChangePreview = {
  from: { plan: PaidPlanId; cycle: BillingCycle }
  to: { plan: PaidPlanId; cycle: BillingCycle }
  /** Charged right away, in cents (0 when the change is a credit). */
  dueToday: number
  /** Credited to the customer's balance for future invoices, in cents. */
  credit: number
  /** Today's amount includes tax (Stripe Tax / Managed Payments). */
  taxIncluded: boolean
  currency: string
  /** Proration timestamp the change must reuse so it matches this preview. */
  prorationDate: number
  /** When the new price first renews (ISO). */
  renewsAt: string
}

/** What switching to `plan` / `cycle` would cost today, from Stripe. */
export async function previewPlanChange(
  plan: PaidPlanId,
  cycle: BillingCycle
): Promise<PlanChangePreview | { error: string }> {
  const current = await getCurrentSubscription()
  if ("error" in current) return current
  const { subscription, item } = current

  const price = await resolvePriceId(plan, cycle)
  const prorationDate = Math.floor(Date.now() / 1000)
  const preview = await getStripe().invoices.createPreview({
    customer:
      typeof subscription.customer === "string"
        ? subscription.customer
        : subscription.customer.id,
    subscription: subscription.id,
    subscription_details: {
      items: [{ id: item.id, price }],
      proration_behavior: PRORATION,
      proration_date: prorationDate,
    },
  })

  // Same interval: the renewal date stays. A new interval restarts the
  // billing cycle today.
  const renewsAt =
    cycle === current.cycle
      ? new Date(item.current_period_end * 1000)
      : (() => {
          const date = new Date(prorationDate * 1000)
          if (cycle === "yearly") date.setFullYear(date.getFullYear() + 1)
          else date.setMonth(date.getMonth() + 1)
          return date
        })()

  return {
    from: { plan: current.plan, cycle: current.cycle },
    to: { plan, cycle },
    dueToday: preview.amount_due,
    credit: preview.total < 0 ? -preview.total : 0,
    taxIncluded: preview.total !== preview.subtotal,
    currency: preview.currency,
    prorationDate,
    renewsAt: renewsAt.toISOString(),
  }
}
