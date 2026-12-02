import { cookies } from "next/headers"

import type { BillingCycle } from "@/lib/pricing"
import { createClient } from "@/lib/supabase/server"

export type Billing = {
  /** Has a Stripe customer, so the billing portal (invoices, card) can open. */
  hasCustomer: boolean
  hasSubscription: boolean
  status: string | null
  cycle: BillingCycle | null
  /** Next renewal (ISO). */
  periodEnd: string | null
  /** Scheduled cancellation (ISO); null when it renews. */
  cancelAt: string | null
}

const EMPTY: Billing = {
  hasCustomer: false,
  hasSubscription: false,
  status: null,
  cycle: null,
  periodEnd: null,
  cancelAt: null,
}

/** The signed-in user's billing state (their own `user_plans` row, via RLS). */
export async function getBilling(): Promise<Billing> {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase
    .from("user_plans")
    .select(
      "stripe_customer_id, stripe_subscription_id, subscription_status, billing_cycle, current_period_end, cancel_at"
    )
    .maybeSingle()
  // An error here usually means the billing migration isn't applied yet.
  if (error || !data) return EMPTY

  const row = data as {
    stripe_customer_id: string | null
    stripe_subscription_id: string | null
    subscription_status: string | null
    billing_cycle: BillingCycle | null
    current_period_end: string | null
    cancel_at: string | null
  }
  return {
    hasCustomer: Boolean(row.stripe_customer_id),
    hasSubscription: Boolean(row.stripe_subscription_id),
    status: row.subscription_status,
    cycle: row.billing_cycle,
    periodEnd: row.current_period_end,
    cancelAt: row.cancel_at,
  }
}

/** The caller's current Stripe subscription id, if any. */
export async function getStripeSubscriptionId(): Promise<string | null> {
  const supabase = createClient(await cookies())
  const { data } = await supabase
    .from("user_plans")
    .select("stripe_subscription_id")
    .maybeSingle()
  return (
    (data as { stripe_subscription_id: string | null } | null)
      ?.stripe_subscription_id ?? null
  )
}

/** The caller's Stripe customer id, if they've ever checked out. */
export async function getStripeCustomerId(): Promise<string | null> {
  const supabase = createClient(await cookies())
  const { data } = await supabase
    .from("user_plans")
    .select("stripe_customer_id")
    .maybeSingle()
  return (
    (data as { stripe_customer_id: string | null } | null)
      ?.stripe_customer_id ?? null
  )
}
