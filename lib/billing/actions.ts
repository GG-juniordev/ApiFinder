"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { getUserPlan } from "@/lib/ai/plan"
import { requireUser } from "@/lib/auth/dal"
import { checkoutPath, isBillingCycle, isPaidPlan } from "@/lib/billing/plans"
import { getBilling, getStripeCustomerId } from "@/lib/billing/queries"
import { getStripe, resolvePriceId, siteOrigin } from "@/lib/billing/stripe"

async function origin() {
  const h = await headers()
  const host = h.get("x-forwarded-host") ?? h.get("host")
  const protocol = h.get("x-forwarded-proto") ?? "http"
  return siteOrigin(h.get("origin") ?? `${protocol}://${host}`)
}

/**
 * Start a Stripe Checkout subscription for the plan in the form, then send
 * the browser to Stripe's hosted payment page. Subscribers are sent to the
 * billing portal instead, where plan changes are prorated.
 *
 * The plan is only granted later, from Stripe's own data (webhook or the
 * success page), never from anything the browser sends.
 */
export async function startCheckout(formData: FormData) {
  const plan = formData.get("plan")
  const cycle = formData.get("billing")
  if (!isPaidPlan(plan) || !isBillingCycle(cycle)) redirect("/pricing")

  const user = await requireUser(checkoutPath(plan, cycle))
  const [currentPlan, billing] = await Promise.all([getUserPlan(), getBilling()])
  if (currentPlan !== "explorer" && billing.hasSubscription) {
    await openBillingPortal()
  }

  const base = await origin()
  let url: string | null = null
  try {
    const customer = await getStripeCustomerId()
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: await resolvePriceId(plan, cycle), quantity: 1 }],
      client_reference_id: user.id,
      ...(customer
        ? { customer }
        : user.email
          ? { customer_email: user.email }
          : {}),
      metadata: { user_id: user.id },
      subscription_data: { metadata: { user_id: user.id } },
      allow_promotion_codes: true,
      success_url: `${base}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}${checkoutPath(plan, cycle)}`,
    })
    url = session.url
  } catch (error) {
    console.error("[billing] checkout session failed", error)
  }

  // redirect() throws, so it stays outside the try block.
  redirect(url ?? `${checkoutPath(plan, cycle)}&error=unavailable`)
}

/** Open Stripe's billing portal: change plan, update card, invoices, cancel. */
export async function openBillingPortal() {
  await requireUser("/settings?tab=billing")
  const customer = await getStripeCustomerId()
  if (!customer) redirect("/pricing")

  let url: string | null = null
  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer,
      return_url: `${await origin()}/settings?tab=billing`,
    })
    url = session.url
  } catch (error) {
    console.error("[billing] portal session failed", error)
  }

  redirect(url ?? "/settings?tab=billing&billing=portal_error")
}
