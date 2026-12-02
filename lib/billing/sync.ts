import type Stripe from "stripe"

import { parseLookupKey } from "@/lib/billing/plans"
import { getStripe } from "@/lib/billing/stripe"
import type { PlanId } from "@/lib/pricing"
import { createAdminClient } from "@/lib/supabase/admin"

/** Statuses that keep paid features on (past_due: while Stripe retries the card). */
const ENTITLED = new Set<Stripe.Subscription.Status>(["active", "trialing", "past_due"])

/** Statuses a subscription never comes back from. */
const ENDED = new Set<Stripe.Subscription.Status>(["canceled", "incomplete_expired"])

const toIso = (seconds: number | null | undefined) =>
  seconds ? new Date(seconds * 1000).toISOString() : null

const idOf = (value: string | { id: string } | null) =>
  typeof value === "string" ? value : (value?.id ?? null)

/**
 * Copy a subscription's current state from Stripe into `user_plans`.
 *
 * It always re-fetches the subscription instead of trusting the event payload,
 * so out-of-order or replayed webhooks can't leave a stale plan behind, and
 * running it twice is harmless.
 *
 * The user is found from the subscription's `metadata.user_id` (set at
 * checkout), then `fallbackUserId` (the checkout session's
 * client_reference_id), then the stored customer id.
 */
export async function syncSubscription(subscriptionId: string, fallbackUserId?: string | null) {
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId)
  const admin = createAdminClient()
  const customerId = idOf(subscription.customer)

  let userId = subscription.metadata?.user_id || fallbackUserId || null
  if (!userId && customerId) {
    const { data } = await admin
      .from("user_plans")
      .select("user_id")
      .eq("stripe_customer_id", customerId)
      .maybeSingle()
    userId = (data as { user_id: string } | null)?.user_id ?? null
  }
  if (!userId) {
    console.warn("[billing] no user for subscription", subscription.id)
    return null
  }

  const { data: current } = await admin
    .from("user_plans")
    .select("stripe_subscription_id")
    .eq("user_id", userId)
    .maybeSingle()
  const storedId = (current as { stripe_subscription_id: string | null } | null)
    ?.stripe_subscription_id
  const entitled = ENTITLED.has(subscription.status)

  // A user tracks one subscription. An old one ending must not downgrade a
  // newer active one.
  if (storedId && storedId !== subscription.id && !entitled) return null

  const item = subscription.items.data[0]
  const parsed = parseLookupKey(item?.price.lookup_key)
  if (!parsed) console.warn("[billing] unknown price on", subscription.id, item?.price.id)

  const plan: PlanId = entitled && parsed ? parsed.plan : "explorer"
  const periodEnd = item?.current_period_end ?? null
  const cancelAt =
    subscription.cancel_at ?? (subscription.cancel_at_period_end ? periodEnd : null)

  const { error } = await admin.from("user_plans").upsert(
    {
      user_id: userId,
      plan,
      stripe_customer_id: customerId,
      // Forget a subscription once it has ended, so the next upgrade goes
      // through checkout instead of the billing portal.
      stripe_subscription_id: ENDED.has(subscription.status) ? null : subscription.id,
      subscription_status: subscription.status,
      billing_cycle: parsed?.cycle ?? null,
      current_period_end: toIso(periodEnd),
      cancel_at: entitled ? toIso(cancelAt) : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  )
  // 23503: the user no longer exists (account deleted). Nothing to sync, and
  // throwing would make Stripe retry this event for days.
  if (error?.code === "23503") {
    console.warn("[billing] subscription for a deleted user", subscription.id)
    return null
  }
  if (error) throw new Error(`[billing] user_plans upsert failed: ${error.message}`)
  return { userId, plan }
}
