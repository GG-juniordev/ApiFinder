import type Stripe from "stripe"

import { getStripe } from "@/lib/billing/stripe"
import { syncSubscription } from "@/lib/billing/sync"

/**
 * Stripe webhook: keeps `user_plans` in sync with subscriptions.
 *
 * Register this URL in the Stripe dashboard (or `stripe listen
 * --forward-to localhost:3000/api/webhooks/stripe` locally) for:
 *   checkout.session.completed
 *   customer.subscription.created / updated / deleted / paused / resumed
 *
 * Signed-out by nature, so it's listed in SELF_AUTHENTICATED_ROUTES; the
 * Stripe signature is what authenticates it.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const signature = request.headers.get("stripe-signature")
  if (!secret) {
    console.error("[billing] STRIPE_WEBHOOK_SECRET is not set")
    return Response.json({ error: "Webhook not configured" }, { status: 500 })
  }
  if (!signature) return Response.json({ error: "Missing signature" }, { status: 400 })

  let event: Stripe.Event
  try {
    // The signature covers the exact raw bytes, so read text, not JSON.
    event = await getStripe().webhooks.constructEventAsync(
      await request.text(),
      signature,
      secret
    )
  } catch {
    return Response.json({ error: "Invalid signature" }, { status: 400 })
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object
        if (session.mode === "subscription" && session.subscription) {
          const id =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id
          await syncSubscription(id, session.client_reference_id)
        }
        break
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
      case "customer.subscription.paused":
      case "customer.subscription.resumed":
        await syncSubscription(event.data.object.id)
        break
    }
  } catch (error) {
    // 500 makes Stripe retry with backoff.
    console.error(`[billing] failed to handle ${event.type} (${event.id})`, error)
    return Response.json({ error: "Sync failed" }, { status: 500 })
  }

  return Response.json({ received: true })
}
