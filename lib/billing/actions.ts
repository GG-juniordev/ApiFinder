"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { getUserPlan } from "@/lib/ai/plan"
import { requireUser } from "@/lib/auth/dal"
import { checkoutPath, isBillingCycle, isPaidPlan } from "@/lib/billing/plans"
import { getBilling, getStripeCustomerId } from "@/lib/billing/queries"
import { getCurrentSubscription, PRORATION } from "@/lib/billing/change"
import { getStripe, resolvePriceId, siteOrigin } from "@/lib/billing/stripe"
import { syncSubscription } from "@/lib/billing/sync"
import { limitAccount } from "@/lib/rate-limit"
import { getMembership } from "@/lib/team/queries"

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
  // Express consent to immediate access (EU/UK withdrawal-right waiver).
  if (formData.get("immediate_access") !== "yes") {
    redirect(`${checkoutPath(plan, cycle)}&error=consent`)
  }
  // Each attempt creates a Stripe Checkout session.
  if (await limitAccount(user.id)) {
    redirect(`${checkoutPath(plan, cycle)}&error=rate_limited`)
  }
  const [currentPlan, billing, membership] = await Promise.all([
    getUserPlan(),
    getBilling(),
    getMembership(),
  ])
  // A team seat already includes the Team plan, paid by the team owner:
  // never sell a second plan on top of it.
  if (membership?.role === "member") {
    redirect(`${checkoutPath(plan, cycle)}&error=seat`)
  }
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
      metadata: { user_id: user.id, immediate_access_consent: "yes" },
      subscription_data: { metadata: { user_id: user.id } },
      allow_promotion_codes: true,
      // This account uses Stripe Managed Payments (Stripe is the merchant of
      // record and handles tax), which rejects `custom_text` and manages tax
      // itself: keep STRIPE_AUTOMATIC_TAX unset. Only set it to "true" if
      // Managed Payments is turned off and Stripe Tax is set up instead.
      // The withdrawal-right consent is collected on our own /checkout page.
      ...(process.env.STRIPE_AUTOMATIC_TAX === "true"
        ? {
            automatic_tax: { enabled: true },
            billing_address_collection: "required" as const,
            tax_id_collection: { enabled: true },
            ...(customer
              ? { customer_update: { address: "auto" as const, name: "auto" as const } }
              : {}),
          }
        : {}),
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

/**
 * Switch the caller's subscription to another plan or billing period right
 * away (Pro → Team, Team → Pro, monthly ↔ yearly). Stripe bills or credits
 * the prorated difference immediately; if the payment fails, nothing changes
 * (`error_if_incomplete`). The proration date comes from the preview the user
 * reviewed, so the charge matches what they saw.
 */
export async function changePlan(formData: FormData) {
  const plan = formData.get("plan")
  const cycle = formData.get("billing")
  if (!isPaidPlan(plan) || !isBillingCycle(cycle)) redirect("/pricing")
  const user = await requireUser(checkoutPath(plan, cycle))
  if (await limitAccount(user.id)) {
    redirect(`${checkoutPath(plan, cycle)}&error=rate_limited`)
  }

  // Within the last hour, or now: never in the future or long stale.
  const now = Math.floor(Date.now() / 1000)
  const reviewed = Number(formData.get("proration_date"))
  const prorationDate =
    Number.isInteger(reviewed) && reviewed <= now && now - reviewed < 3600
      ? reviewed
      : now

  let destination: string | null = null
  try {
    const current = await getCurrentSubscription()
    if ("error" in current) throw new Error(current.error)
    if (current.plan === plan && current.cycle === cycle) {
      destination = "/settings?tab=billing"
    } else {
      const updated = await getStripe().subscriptions.update(
        current.subscription.id,
        {
          items: [
            { id: current.item.id, price: await resolvePriceId(plan, cycle) },
          ],
          proration_behavior: PRORATION,
          proration_date: prorationDate,
          payment_behavior: "error_if_incomplete",
        }
      )
      // Don't wait for the webhook: the new plan applies on the next page.
      await syncSubscription(updated.id)
      destination =
        plan === "team" && current.plan !== "team"
          ? "/team?upgraded=1"
          : "/settings?tab=billing&billing=changed"
    }
  } catch (error) {
    console.error("[billing] plan change failed", error)
  }

  redirect(destination ?? `${checkoutPath(plan, cycle)}&error=change_failed`)
}

/** Open Stripe's billing portal: change plan, update card, invoices, cancel. */
export async function openBillingPortal() {
  const user = await requireUser("/settings?tab=billing")
  if (await limitAccount(user.id)) {
    redirect("/settings?tab=billing&billing=portal_error")
  }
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
