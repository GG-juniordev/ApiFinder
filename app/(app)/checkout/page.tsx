import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Lock,
  Mail,
  RotateCcw,
  Users,
} from "lucide-react"

import { CheckoutSteps } from "@/components/billing/checkout-steps"
import { SubmitButton } from "@/components/billing/submit-button"
import { PlanFeatures } from "@/components/pricing/plan-features"
import { getOwnPlan } from "@/lib/ai/plan"
import { requireUser } from "@/lib/auth/dal"
import {
  changePlan,
  openBillingPortal,
  startCheckout,
} from "@/lib/billing/actions"
import { previewPlanChange, type PlanChangePreview } from "@/lib/billing/change"
import {
  PAID_PLANS,
  checkoutPath,
  isBillingCycle,
  isPaidPlan,
} from "@/lib/billing/plans"
import { getBilling } from "@/lib/billing/queries"
import { estimateTax, visitorCountry } from "@/lib/billing/tax"
import {
  PLANS,
  TEAM_SEATS,
  priceFor,
  type BillingCycle,
} from "@/lib/pricing"
import { getMembership } from "@/lib/team/queries"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Checkout" }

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
  searchParams: Promise<{
    plan?: string
    billing?: string
    error?: string
    /** Development only: preview the tax estimate for a country (?country=IT). */
    country?: string
  }>
}) {
  const { plan: planId, billing, error, country: countryParam } =
    await searchParams
  if (!isPaidPlan(planId)) redirect("/pricing")
  const cycle: BillingCycle = isBillingCycle(billing) ? billing : "monthly"

  const [user, currentPlan, account, membership, geoCountry] = await Promise.all([
    requireUser(checkoutPath(planId, cycle)),
    // The plan the user pays for (not one they get through a team seat).
    getOwnPlan(),
    getBilling(),
    getMembership(),
    visitorCountry(),
  ])
  const plan = PLANS.find((p) => p.id === planId)!
  const subscribed = currentPlan !== "explorer" && account.hasSubscription
  const current = PLANS.find((p) => p.id === currentPlan)
  const currentPlanName = current?.name
  const currentCycle = account.cycle ?? "monthly"
  // A subscriber who picked another plan or billing period: switch in place.
  const changing =
    subscribed && (planId !== currentPlan || cycle !== currentCycle)
  const featuresPlan = subscribed && !changing && current ? current : plan

  let preview: PlanChangePreview | null = null
  let previewError: string | null = null
  if (changing) {
    try {
      const result = await previewPlanChange(planId, cycle)
      if ("error" in result) previewError = result.error
      else preview = result
    } catch (cause) {
      console.error("[billing] plan change preview failed", cause)
      previewError =
        "We couldn't price this change right now. Try again in a moment."
    }
  }
  const upgradeToTeam = changing && planId === "team" && currentPlan !== "team"
  // Leaving Team: the owner's teammates lose their seats' Team plan.
  const leavingTeam = changing && currentPlan === "team" && planId !== "team"
  const ownsTeam = membership?.role === "owner"

  const { billedYearly } = priceFor(plan, cycle)
  const listPrice =
    cycle === "yearly" ? plan.monthlyPrice * 12 : plan.monthlyPrice
  const total = cycle === "yearly" ? billedYearly : plan.monthlyPrice
  const discount = listPrice - total
  const interval = cycle === "yearly" ? "year" : "month"
  // Prices are tax-exclusive; Stripe (merchant of record) charges the exact
  // tax on the next step. Show an estimate from the visitor's country.
  const taxCountry =
    process.env.NODE_ENV !== "production" && countryParam
      ? countryParam.toUpperCase()
      : geoCountry
  const tax = estimateTax(Math.round(total * 100), taxCountry)
  const money = (cents: number, currency = "usd") =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(cents / 100)
  const cycleLabel = (c: BillingCycle) =>
    c === "yearly" ? "Yearly" : "Monthly"

  // A team seat already includes the Team plan (paid by the team owner):
  // explain instead of offering a second subscription. startCheckout
  // refuses it server-side too.
  if (membership?.role === "member" && !subscribed) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 pb-24 sm:px-6">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <span className="flex size-11 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-400">
            <Users aria-hidden="true" className="size-5" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-balance">
            Your plan comes from your team
          </h1>
          <p className="mt-2 text-[15px] text-pretty text-muted-foreground">
            Your seat on {membership.teamName} already includes everything in
            the Team plan, paid for by the team owner, so there&apos;s nothing
            to buy. To get a plan of your own, leave the team first.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link href="/team" className={cn(primaryButton, "sm:w-auto")}>
              Go to your team
            </Link>
            <Link
              href="/pricing"
              className={cn(
                "inline-flex h-11 items-center justify-center rounded-lg border border-border px-5 text-sm font-medium transition-colors hover:bg-muted",
                focusRing
              )}
            >
              Back to plans
            </Link>
          </div>
        </div>
      </div>
    )
  }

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
            {!subscribed
              ? `Upgrade to ${plan.name}`
              : !changing
                ? `You're on ${currentPlanName}`
                : planId !== currentPlan
                  ? `Switch to ${plan.name}`
                  : `Switch to ${cycle} billing`}
          </h1>
          <p className="mt-2 max-w-lg text-[15px] text-pretty text-muted-foreground">
            {!subscribed
              ? "Review your plan and billing period. You'll enter payment details on the next step."
              : !changing
                ? "Pick another plan or billing period to switch right away. Your card and invoices are in the billing portal."
                : `Your ${currentPlanName} subscription changes right away, with the card you already use. You only pay the difference for the rest of your billing period.`}
          </p>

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
                    badge={
                      subscribed && id === currentPlan ? "Current" : undefined
                    }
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
                badge={
                  subscribed &&
                  planId === currentPlan &&
                  currentCycle === "monthly"
                    ? "Current"
                    : undefined
                }
              />
              <OptionCard
                href={checkoutPath(planId, "yearly")}
                selected={cycle === "yearly"}
                title="Yearly"
                aside={`${usdWhole.format(priceFor(plan, "yearly").perMonth)}/mo`}
                detail={`Billed ${usdWhole.format(priceFor(plan, "yearly").billedYearly)} a year`}
                badge={
                  subscribed &&
                  planId === currentPlan &&
                  currentCycle === "yearly"
                    ? "Current"
                    : `Save ${usdWhole.format(plan.monthlyPrice * 12 - priceFor(plan, "yearly").billedYearly)}`
                }
              />
            </div>
          </Fieldset>

          <Fieldset
            legend={
              subscribed && !changing ? "Included in your plan" : "What you get"
            }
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
                {changing
                  ? "Plan change"
                  : subscribed
                    ? "Your subscription"
                    : "Order summary"}
              </h2>
            </div>

            {changing ? (
              <div className="px-6 py-5 text-sm">
                <dl className="space-y-3">
                  <SummaryRow
                    label="Now"
                    value={`${currentPlanName} · ${cycleLabel(currentCycle)}`}
                  />
                  <SummaryRow
                    label="New plan"
                    value={`${plan.name} · ${cycleLabel(cycle)}`}
                  />
                  {preview && preview.credit > 0 && (
                    <SummaryRow
                      label="Credit for unused time"
                      value={`−${money(preview.credit, preview.currency)}`}
                      tone="positive"
                    />
                  )}
                </dl>
                <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-border pt-4">
                  <span className="font-medium">Due today</span>
                  <span className="text-2xl font-semibold tracking-tight tabular-nums">
                    {preview ? money(preview.dueToday, preview.currency) : "—"}
                  </span>
                </div>
                {preview && (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {preview.dueToday > 0
                      ? "Prorated for the rest of your billing period"
                      : "Nothing to pay today"}
                    {preview.taxIncluded && preview.dueToday > 0
                      ? ", tax included"
                      : ""}
                    .{" "}
                    {preview.credit > 0 &&
                      "The credit is applied to your next invoices. "}
                    Then {usd.format(total)} per {interval}, starting{" "}
                    {new Date(preview.renewsAt).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                    .
                  </p>
                )}
                {leavingTeam && ownsTeam && (
                  <p className="mt-4 flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2.5 text-xs text-amber-800 ring-1 ring-amber-500/25 ring-inset dark:text-amber-200">
                    <AlertTriangle
                      aria-hidden="true"
                      className="mt-px size-3.5 shrink-0"
                    />
                    Your teammates lose the Team plan when you switch. Your team
                    and what it shares are kept, so they get it back if you
                    return to Team.
                  </p>
                )}
                {upgradeToTeam && (
                  <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
                    <Users
                      aria-hidden="true"
                      className="mt-px size-3.5 shrink-0 text-sky-500"
                    />
                    Next, you&apos;ll name your team and get an invite link for
                    up to {TEAM_SEATS} developers.
                  </p>
                )}
              </div>
            ) : subscribed ? (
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
                      label={`Yearly discount (${Math.round((discount / listPrice) * 100)}%)`}
                      value={`−${usd.format(discount)}`}
                      tone="positive"
                    />
                  )}
                  {tax.kind === "estimate" ? (
                    <>
                      <SummaryRow label="Subtotal" value={usd.format(total)} />
                      <SummaryRow
                        label={`Estimated ${tax.name} (${tax.rate}%, ${tax.country})`}
                        value={money(tax.taxCents)}
                      />
                    </>
                  ) : (
                    <SummaryRow label="Tax" value="Calculated at payment" />
                  )}
                </dl>
                <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-border pt-4">
                  <span className="font-medium">
                    {tax.kind === "estimate" ? "Estimated total today" : "Due today"}
                  </span>
                  <span className="text-2xl font-semibold tracking-tight tabular-nums">
                    {tax.kind === "estimate"
                      ? money(tax.totalCents)
                      : usd.format(total)}
                  </span>
                </div>
                {tax.kind === "unknown" && (
                  <p className="mt-1 text-right text-xs text-muted-foreground">
                    + tax where applicable
                  </p>
                )}
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {tax.kind === "estimate" ? (
                    <>
                      Tax is estimated from your location; Stripe confirms the
                      exact amount from your billing address on the next step.{" "}
                    </>
                  ) : (
                    <>
                      Any sales tax or VAT is calculated from your billing
                      address on the next step.{" "}
                    </>
                  )}
                  Renews automatically at {usd.format(total)} per {interval}{" "}
                  plus applicable tax, starting {renewalDate(cycle)}, until you
                  cancel. Prices in USD. Promo codes can be added on the next
                  step.
                </p>
              </div>
            )}

            <div className="border-t border-border px-6 py-5">
              {(error || previewError) && (
                <p
                  role="alert"
                  className="mb-4 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive ring-1 ring-destructive/20 ring-inset"
                >
                  {previewError ??
                    (error === "change_failed"
                      ? "We couldn't change your plan. Nothing was charged. If your card was declined, update it in the billing portal and try again."
                      : error === "consent"
                        ? "Please confirm the box below to continue."
                        : error === "rate_limited"
                          ? "Too many attempts in a short time. Wait a minute and try again. Nothing was charged."
                          : "We couldn't open checkout. Nothing was charged. Try again in a moment.")}
                </p>
              )}
              {changing ? (
                preview ? (
                  <form action={changePlan}>
                    <input type="hidden" name="plan" value={plan.id} />
                    <input type="hidden" name="billing" value={cycle} />
                    <input
                      type="hidden"
                      name="proration_date"
                      value={preview.prorationDate}
                    />
                    <SubmitButton
                      pendingLabel="Switching your plan…"
                      className={primaryButton}
                    >
                      {planId !== currentPlan
                        ? `Switch to ${plan.name}`
                        : `Switch to ${cycle} billing`}
                      {preview.dueToday > 0 &&
                        ` · Pay ${money(preview.dueToday, preview.currency)}`}
                    </SubmitButton>
                  </form>
                ) : (
                  <form action={openBillingPortal}>
                    <SubmitButton
                      pendingLabel="Opening billing portal…"
                      className={primaryButton}
                    >
                      Open billing portal
                    </SubmitButton>
                  </form>
                )
              ) : subscribed ? (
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
                  {/* EU/UK consumer law: express consent to start the digital
                      service now, acknowledging the loss of the 14-day
                      withdrawal right. Checked again on the server. */}
                  <label className="mb-4 flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
                    <input
                      type="checkbox"
                      name="immediate_access"
                      value="yes"
                      required
                      className="mt-0.5 size-4 shrink-0 accent-sky-500"
                    />
                    <span>
                      I want access to {plan.name} right away and understand
                      that I lose my 14-day right of withdrawal once it starts.
                      My subscription renews automatically every {interval}{" "}
                      until I cancel. See{" "}
                      <Link
                        href="/terms#refunds"
                        className="underline underline-offset-2 hover:text-foreground"
                      >
                        refunds
                      </Link>
                      .
                    </span>
                  </label>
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
