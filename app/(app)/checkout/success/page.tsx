import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Check, Clock } from "lucide-react"

import { CheckoutSteps } from "@/components/billing/checkout-steps"
import { RefreshChrome } from "@/components/billing/refresh-chrome"
import { PlanFeatures } from "@/components/pricing/plan-features"
import { requireUser } from "@/lib/auth/dal"
import { getStripe } from "@/lib/billing/stripe"
import { syncSubscription } from "@/lib/billing/sync"
import { PLANS } from "@/lib/pricing"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Welcome aboard — API Finder" }

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"

/**
 * Stripe redirects here after payment. The session is re-read from Stripe and
 * must belong to the signed-in user; the plan is then synced right away so
 * the upgrade shows without waiting for the webhook (which does the same).
 */
async function confirm(sessionId: string, userId: string) {
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId)
    if (session.client_reference_id !== userId) return null
    if (session.status !== "complete" || !session.subscription)
      return { pending: true as const }
    const subscriptionId =
      typeof session.subscription === "string"
        ? session.subscription
        : session.subscription.id
    const result = await syncSubscription(subscriptionId, userId)
    return result
      ? { pending: false as const, plan: result.plan }
      : { pending: true as const }
  } catch (error) {
    console.error("[billing] checkout confirmation failed", error)
    return { pending: true as const }
  }
}

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>
}) {
  const user = await requireUser("/settings?tab=billing")
  const { session_id: sessionId } = await searchParams
  const result =
    sessionId && /^cs_[A-Za-z0-9_]+$/.test(sessionId)
      ? await confirm(sessionId, user.id)
      : null

  const confirmed = result && !result.pending && result.plan !== "explorer"
  const plan = confirmed ? PLANS.find((p) => p.id === result.plan) : null

  return (
    <div className="mx-auto max-w-xl px-4 pt-8 pb-24 sm:px-6 sm:pt-10">
      {confirmed && <RefreshChrome />}

      <div className="flex justify-end">
        <CheckoutSteps current={confirmed ? 3 : 2} />
      </div>

      <div className="mt-10 rounded-2xl border border-border bg-card">
        <div className="px-6 pt-8 pb-6 text-center sm:px-10">
          <span
            className={cn(
              "mx-auto flex size-12 items-center justify-center rounded-full",
              confirmed
                ? "bg-sky-500 text-zinc-950"
                : "bg-muted text-muted-foreground ring-1 ring-border ring-inset"
            )}
          >
            {confirmed ? (
              <Check aria-hidden="true" className="size-6" strokeWidth={2.5} />
            ) : (
              <Clock aria-hidden="true" className="size-6" />
            )}
          </span>

          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-balance">
            {confirmed && plan
              ? `You're on ${plan.name}`
              : result === null
                ? "We couldn't find that checkout"
                : "Confirming your payment"}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-pretty text-muted-foreground">
            {confirmed
              ? "Thanks for upgrading. Your new limits are active now, and your invoice is in Billing."
              : result === null
                ? "If you were charged, your plan updates within a minute. You can check its status in Billing."
                : "Stripe is still finishing up. Your plan updates automatically within a minute, so refresh this page shortly."}
          </p>
        </div>

        {plan && (
          <div className="border-t border-border px-6 py-5 sm:px-10">
            <h2 className="text-sm font-semibold">Now unlocked</h2>
            <PlanFeatures
              features={plan.features.filter((f) => !f.soon)}
              className="mt-3 space-y-2.5"
            />
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-border px-6 py-5 sm:flex-row sm:px-10">
          <Link
            href={confirmed ? "/ai" : "/settings?tab=billing"}
            className={cn(
              "inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors hover:bg-sky-400",
              focusRing
            )}
          >
            {confirmed ? "Start a project" : "Check billing status"}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <Link
            href={confirmed ? "/settings?tab=billing" : "/explore"}
            className={cn(
              "inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted",
              focusRing
            )}
          >
            {confirmed ? "View billing" : "Back to Explore"}
          </Link>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Questions about a charge? Manage invoices and payment methods in{" "}
        <Link
          href="/settings?tab=billing"
          className="underline underline-offset-2 hover:text-foreground"
        >
          Settings → Billing
        </Link>
        .
      </p>
    </div>
  )
}
