/**
 * Plans and prices: single source of truth for the landing page pricing
 * section and the /pricing page.
 */

export type BillingCycle = "monthly" | "yearly"
export type PlanId = "explorer" | "pro" | "team"

/**
 * Explorer (free) AI Workspace limits. The project limit is also enforced by
 * a database trigger (supabase/migrations/20261124000400_ai_limits_and_context.sql):
 * keep both in sync.
 */
export const EXPLORER_PROJECT_LIMIT = 5
/** AI messages per rolling 24 hours (chat turns and agent prompts). */
export const EXPLORER_DAILY_MESSAGES = 15

/** Discount applied to yearly billing (shown as "Save 20%"). */
export const YEARLY_DISCOUNT = 0.2

export type Plan = {
  id: PlanId
  name: string
  description: string
  /** Monthly list price in USD. */
  monthlyPrice: number
  highlighted?: boolean
  features: string[]
  /** CTA label for signed-out visitors. */
  guestCta: string
  /** CTA label for signed-in users (upgrade). */
  memberCta: string
}

export const PLANS: Plan[] = [
  {
    id: "explorer",
    name: "Explorer",
    description: "For curious developers getting a feel for the directory.",
    monthlyPrice: 0,
    features: [
      "Basic API browsing",
      "Dynamic documentation previews",
      `${EXPLORER_PROJECT_LIMIT} AI project chats, ${EXPLORER_DAILY_MESSAGES} messages a day`,
    ],
    guestCta: "Get started",
    memberCta: "Current plan",
  },
  {
    id: "pro",
    name: "Pro Developer",
    description: "For developers who integrate APIs every week.",
    monthlyPrice: 15,
    highlighted: true,
    features: [
      "Everything in Explorer",
      "Unlimited AI workspace",
      "Save custom endpoints",
      "Priority search",
    ],
    guestCta: "Start with Pro",
    memberCta: "Upgrade to Pro",
  },
  {
    id: "team",
    name: "Team",
    description: "For teams that share APIs, keys, and knowledge.",
    monthlyPrice: 49,
    features: [
      "Everything in Pro",
      "Shared workspaces",
      "API key vault",
      "Custom collections",
    ],
    guestCta: "Start with Team",
    memberCta: "Upgrade to Team",
  },
]

/** Effective price for a billing cycle (whole dollars per month). */
export function priceFor(plan: Plan, cycle: BillingCycle) {
  const perMonth =
    cycle === "yearly"
      ? Math.round(plan.monthlyPrice * (1 - YEARLY_DISCOUNT))
      : plan.monthlyPrice
  return { perMonth, billedYearly: perMonth * 12 }
}

/** Where a plan's CTA leads. Checkout is not built yet. */
export function planHref(plan: Plan, cycle: BillingCycle, signedIn: boolean) {
  const query = `plan=${plan.id}&billing=${cycle}`
  if (!signedIn) return plan.id === "explorer" ? "/signup" : `/signup?${query}`
  return `/checkout?${query}`
}

/** Feature comparison: values are [Explorer, Pro, Team]. */
export type ComparisonValue = boolean | string
export const COMPARISON: {
  group: string
  rows: {
    label: string
    values: [ComparisonValue, ComparisonValue, ComparisonValue]
  }[]
}[] = [
  {
    group: "Discovery",
    rows: [
      { label: "Browse the full API directory", values: [true, true, true] },
      {
        label: "Filter by category, language, protocol and pricing",
        values: [true, true, true],
      },
      { label: "Dynamic documentation previews", values: [true, true, true] },
      { label: "Save APIs to your library", values: [true, true, true] },
      { label: "Priority search", values: [false, true, true] },
      { label: "Save custom endpoints", values: [false, true, true] },
    ],
  },
  {
    group: "AI Workspace",
    rows: [
      {
        label: "Saved AI project chats",
        values: [`${EXPLORER_PROJECT_LIMIT}`, "Unlimited", "Unlimited"],
      },
      {
        label: "AI messages",
        values: [`${EXPLORER_DAILY_MESSAGES} / day`, "Unlimited", "Unlimited"],
      },
      {
        label: "AI coding-agent setup prompts",
        values: [true, true, true],
      },
      { label: "Integration code in any language", values: [true, true, true] },
      {
        label: "Context-aware answers from API docs",
        values: [true, true, true],
      },
    ],
  },
  {
    group: "Collaboration",
    rows: [
      { label: "Shared workspaces", values: [false, false, true] },
      { label: "API key vault", values: [false, false, true] },
      { label: "Custom collections", values: [false, false, true] },
    ],
  },
]

export const PRICING_FAQ = [
  {
    question: "Is there a free plan?",
    answer:
      `Yes. Explorer is free forever: browse the full directory, read dynamic documentation previews and save ${EXPLORER_PROJECT_LIMIT} AI project chats with ${EXPLORER_DAILY_MESSAGES} AI messages a day. No credit card required.`,
  },
  {
    question: "How does yearly billing work?",
    answer: `Yearly plans are billed once a year and cost ${YEARLY_DISCOUNT * 100}% less than paying monthly. You can switch between monthly and yearly billing at any time.`,
  },
  {
    question: "Can I cancel anytime?",
    answer:
      "Yes. You can cancel whenever you like and keep your paid features until the end of the current billing period, then you move back to Explorer.",
  },
  {
    question: "What happens when I hit the free AI limits?",
    answer: `You can keep browsing APIs and reading your saved chats. Free messages come back 24 hours after you use them, and you can delete an old project chat to free up one of your ${EXPLORER_PROJECT_LIMIT} slots. Upgrade to Pro for an unlimited AI workspace.`,
  },
  {
    question: "What does the Team plan add?",
    answer:
      "Everything in Pro, plus shared workspaces, a secure API key vault and custom collections, so your team works from the same set of APIs and credentials.",
  },
]
