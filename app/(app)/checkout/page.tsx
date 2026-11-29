import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, Check, Lock, Mail, RotateCcw } from "lucide-react"

import { CheckoutSteps } from "@/components/billing/checkout-steps"
import { SubmitButton } from "@/components/billing/submit-button"
import { PlanFeatures } from "@/components/pricing/plan-features"
import { getUserPlan } from "@/lib/ai/plan"
import { requireUser } from "@/lib/auth/dal"
import { openBillingPortal, startCheckout } from "@/lib/billing/actions"
import {
  PAID_PLANS,
  checkoutPath,
  isBillingCycle,
  isPaidPlan,
} from "@/lib/billing/plans"
import { getBilling } from "@/lib/billing/queries"
import {
  PLANS,
  YEARLY_DISCOUNT,
  priceFor,
  type BillingCycle,
} from "@/lib/pricing"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Checkout — API Finder" }

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})
/** Plan prices are whole dollars: "$12" rather than "$12.00" on the cards. */
const usdWhole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"

const primaryButton = cn(
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors hover:bg-sky-400",
  focusRing
)

/** Next renewal if the subscription starts today. */
function renewalDate(cycle: BillingCycle) {
  const date = new Date()
  if (cycle === "yearly") date.setFullYear(date.getFullYear() + 1)
  else date.setMonth(date.getMonth() + 1)
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

/** Plan review before handing off to Stripe's hosted checkout. */
export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; billing?: string; error?: string }>
}) {
  const { plan: planId, billing, error } = await searchParams
  if (!isPaidPlan(planId)) redirect("/pricing")
  const cycle: BillingCycle = isBillingCycle(billing) ? billing : "monthly"

  const [user, currentPlan, account] = await Promise.all([
    requireUser(checkoutPath(planId, cycle)),
    getUserPlan(),
    getBilling(),
  ])
  const plan = PLANS.find((p) => p.id === planId)!
  const subscribed = currentPlan !== "explorer" && account.hasSubscription
  const current = PLANS.find((p) => p.id === currentPlan)
  const currentPlanName = current?.name
  const featuresPlan = subscribed && current ? current : plan

  const { billedYearly } = priceFor(plan, cycle)
  const listPrice =
    cycle === "yearly" ? plan.monthlyPrice * 12 : plan.monthlyPrice
  const total = cycle === "yearly" ? billedYearly : plan.monthlyPrice
  const discount = listPrice - total
  const interval = cycle === "yearly" ? "year" : "month"

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8 pb-24 sm:px-6 sm:pt-10">
      {/* Top bar: back + progress */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href={`/pricing${cycle === "yearly" ? "?billing=yearly" : ""}`}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground",
            focusRing
          )}
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          Back to plans
        </Link>
        {!subscribed && <CheckoutSteps current={1} />}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-14">
        {/* ------------------------------ Review ------------------------------ */}
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            {subscribed
              ? `You're on ${currentPlanName}`
              : `Upgrade to ${plan.name}`}
          </h1>
          <p className="mt-2 max-w-lg text-[15px] text-pretty text-muted-foreground">
            {subscribed
              ? "Plan changes, billing period and payment method are managed in the billing portal. Changes are prorated automatically."
              : "Review your plan and billing period. You'll enter payment details on the next step."}
          </p>

          {!subscribed && (
            <>
              <Fieldset legend="Plan">
                <div className="grid gap-3 sm:grid-cols-2">
                  {PAID_PLANS.map((id) => {
                    const option = PLANS.find((p) => p.id === id)!
                    return (
                      <OptionCard
                        key={id}
                        href={checkoutPath(id, cycle)}
                        selected={id === plan.id}
                        title={option.name}
                        aside={`${usdWhole.format(priceFor(option, cycle).perMonth)}/mo`}
                        detail={option.description}
                      />
                    )
                  })}
                </div>
              </Fieldset>

              <Fieldset legend="Billing period">
                <div className="grid gap-3 sm:grid-cols-2">
                  <OptionCard
                    href={checkoutPath(planId, "monthly")}
                    selected={cycle === "monthly"}
                    title="Monthly"
                    aside={`${usdWhole.format(plan.monthlyPrice)}/mo`}
                    detail="Billed every month"
                  />
                  <OptionCard
                    href={checkoutPath(planId, "yearly")}
                    selected={cycle === "yearly"}
                    title="Yearly"
                    aside={`${usdWhole.format(priceFor(plan, "yearly").perMonth)}/mo`}
                    detail={`Billed ${usdWhole.format(priceFor(plan, "yearly").billedYearly)} a year`}
                    badge={`Save ${usdWhole.format(plan.monthlyPrice * 12 - priceFor(plan, "yearly").billedYearly)}`}
                  />
                </div>
              </Fieldset>
            </>
          )}

          <Fieldset
            legend={subscribed ? "Included in your plan" : "What you get"}
          >
            <PlanFeatures
              features={featuresPlan.features}
              className="grid space-y-0 gap-x-6 gap-y-3 sm:grid-cols-2"
            />
          </Fieldset>
        </div>

        {/* --------------------------- Order summary -------------------------- */}
        <aside
          aria-labelledby="summary-title"
          className="lg:sticky lg:top-24 lg:self-start"
        >
          <div className="rounded-2xl border border-border bg-card">
            <div className="border-b border-border px-6 py-5">
              <h2 id="summary-title" className="text-sm font-semibold">
                {subscribed ? "Your subscription" : "Order summary"}
              </h2>
            </div>

            {subscribed ? (
              <div className="px-6 py-5 text-sm">
                <dl className="space-y-3">
                  <SummaryRow label="Plan" value={currentPlanName ?? "—"} />
                  {account.cycle && (
                    <SummaryRow
                      label="Billing"
                      value={account.cycle === "yearly" ? "Yearly" : "Monthly"}
                    />
                  )}
                  {account.periodEnd && (
                    <SummaryRow
                      label={account.cancelAt ? "Ends on" : "Renews on"}
                      value={new Date(account.periodEnd).toLocaleDateString(
                        "en-US",
                        {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        }
                      )}
                    />
                  )}
                </dl>
              </div>
            ) : (
              <div className="px-6 py-5 text-sm">
                <dl className="space-y-3">
                  <SummaryRow
                    label={`${plan.name}, ${cycle === "yearly" ? "12 months" : "1 month"}`}
                    value={usd.format(listPrice)}
                  />
                  {discount > 0 && (
                    <SummaryRow
                      label={`Yearly discount (${YEARLY_DISCOUNT * 100}%)`}
                      value={`−${usd.format(discount)}`}
                      tone="positive"
                    />
                  )}
                </dl>
                <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-border pt-4">
                  <span className="font-medium">Due today</span>
                  <span className="text-2xl font-semibold tracking-tight tabular-nums">
                    {usd.format(total)}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Then {usd.format(total)} per {interval}, starting{" "}
                  {renewalDate(cycle)}. Prices in USD. Promo codes can be added
                  on the next step.
                </p>
              </div>
            )}

            <div className="border-t border-border px-6 py-5">
              {error && (
                <p
                  role="alert"
                  className="mb-4 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive ring-1 ring-destructive/20 ring-inset"
                >
                  We couldn&apos;t open checkout. Nothing was charged. Try again
                  in a moment.
                </p>
              )}
              {subscribed ? (
                <form action={openBillingPortal}>
                  <SubmitButton
                    pendingLabel="Opening billing portal…"
                    className={primaryButton}
                  >
                    Manage subscription
                  </SubmitButton>
                </form>
              ) : (
                <form action={startCheckout}>
                  <input type="hidden" name="plan" value={plan.id} />
                  <input type="hidden" name="billing" value={cycle} />
                  <SubmitButton
                    pendingLabel="Opening secure checkout…"
                    className={primaryButton}
                  >
                    <Lock aria-hidden="true" className="size-4" />
                    Continue to payment
                  </SubmitButton>
                </form>
              )}

              <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <Lock
                    aria-hidden="true"
                    className="mt-px size-3.5 shrink-0"
                  />
                  Payment details are handled by Stripe. We never see your card.
                </li>
                <li className="flex items-start gap-2.5">
                  <RotateCcw
                    aria-hidden="true"
                    className="mt-px size-3.5 shrink-0"
                  />
                  Cancel anytime in Settings. You keep access until the period
                  ends.
                </li>
                {user.email && (
                  <li className="flex items-start gap-2.5">
                    <Mail
                      aria-hidden="true"
                      className="mt-px size-3.5 shrink-0"
                    />
                    <span className="min-w-0">
                      Receipts go to{" "}
                      <span className="break-all text-foreground">
                        {user.email}
                      </span>
                    </span>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            By continuing you agree to our{" "}
            <Link
              href="/terms"
              className="underline underline-offset-2 hover:text-foreground"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="underline underline-offset-2 hover:text-foreground"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */

function Fieldset({
  legend,
  children,
}: {
  legend: string
  children: React.ReactNode
}) {
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-sm font-semibold">{legend}</h2>
      {children}
    </section>
  )
}

/** A radio-style choice rendered as a link (each choice is its own URL). */
function OptionCard({
  href,
  selected,
  title,
  aside,
  detail,
  badge,
}: {
  href: string
  selected: boolean
  title: string
  aside: string
  detail: string
  badge?: string
}) {
  return (
    <Link
      href={href}
      replace
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "group relative flex gap-3 rounded-xl border p-4 transition-colors",
        focusRing,
        selected
          ? "border-sky-500 bg-sky-500/[0.06] ring-1 ring-sky-500"
          : "border-border hover:border-foreground/25 hover:bg-muted/40"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
          selected
            ? "border-sky-500 bg-sky-500 text-zinc-950"
            : "border-muted-foreground/40"
        )}
      >
        {selected && <Check className="size-2.5" strokeWidth={3.5} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="flex items-center gap-2 text-sm font-semibold">
            {title}
            {badge && (
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                {badge}
              </span>
            )}
          </span>
          <span className="text-sm font-medium tabular-nums">{aside}</span>
        </span>
        <span className="mt-1 block text-[13px] text-muted-foreground">
          {detail}
        </span>
      </span>
    </Link>
  )
}

function SummaryRow({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: "positive"
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "font-medium tabular-nums",
          tone === "positive" && "text-emerald-700 dark:text-emerald-400"
        )}
      >
        {value}
      </dd>
    </div>
  )
}
