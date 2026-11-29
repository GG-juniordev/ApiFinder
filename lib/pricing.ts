/**
 * Plans and prices: single source of truth for the /pricing page, checkout,
 * Settings → Billing and the landing page.
 *
 * Prices must match the Stripe catalog created by scripts/stripe-setup.mjs
 * (checkout refuses a mismatch): re-run `pnpm stripe:setup` after a change.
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

/** Discount applied to yearly billing (shown as "Save 25%"). */
export const YEARLY_DISCOUNT = 0.25

/** Seats included in the Team plan. */
export const TEAM_SEATS = 5

/**
 * Display names of the Claude models behind each plan. lib/ai/models.ts
 * reads these for MODEL_BY_PLAN, so marketing copy and the model actually
 * used never drift. (Kept here because this module is client-safe.)
 */
export const AI_MODEL_LABELS = {
  free: "Haiku 5.5",
  paid: "Sonnet 5.5",
} as const

export type PlanFeature = {
  label: string
  /** Not shipped yet: rendered with a "Soon" pill. */
  soon?: boolean
}

export type Plan = {
  id: PlanId
  name: string
  description: string
  /** Monthly list price in USD. */
  monthlyPrice: number
  highlighted?: boolean
  /** Short label next to the plan name (e.g. "Most popular"). */
  badge?: string
  features: PlanFeature[]
  /** CTA label for signed-out visitors. */
  guestCta: string
  /** CTA label for signed-in users (upgrade). */
  memberCta: string
}

export const PLANS: Plan[] = [
  {
    id: "explorer",
    name: "Explorer",
    description: "Everything you need to find APIs and try the AI workspace.",
    monthlyPrice: 0,
    badge: "Free forever",
    features: [
      { label: "Full access to 250+ curated APIs" },
      { label: "Direct “Get API Key” links" },
      { label: `Up to ${EXPLORER_PROJECT_LIMIT} AI project chats` },
      {
        label: `${EXPLORER_DAILY_MESSAGES} AI messages a day (Claude ${AI_MODEL_LABELS.free})`,
      },
      { label: "Package-manager-aware install snippets" },
      { label: "Unlimited favorites library" },
    ],
    guestCta: "Start for free",
    memberCta: "Current plan",
  },
  {
    id: "pro",
    name: "Pro Developer",
    description: "For developers who ship integrations every week.",
    monthlyPrice: 12,
    highlighted: true,
    badge: "Most popular",
    features: [
      { label: "Unlimited AI project chats" },
      {
        label: `High-priority AI on Claude ${AI_MODEL_LABELS.paid}, with higher daily limits`,
      },
      {
        label:
          "Higher-limit 1-click agent setup prompts (Cursor, Claude Code, Windsurf)",
      },
      { label: "MCP server & Agent Skills detection", soon: true },
      { label: "Priority API submission review" },
    ],
    guestCta: "Start with Pro",
    memberCta: "Upgrade to Pro",
  },
  {
    id: "team",
    name: "Team",
    description: "For small teams building on a shared stack.",
    monthlyPrice: 39,
    badge: `Up to ${TEAM_SEATS} seats`,
    features: [
      { label: "Everything in Pro" },
      { label: `Up to ${TEAM_SEATS} developer seats`, soon: true },
      { label: "Shared project stacks & team API favorites", soon: true },
      { label: "Priority support" },
      { label: "1 Featured API placement credit per quarter" },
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

/**
 * Where a plan's CTA leads: the checkout review page (then Stripe), through
 * signup for visitors. Explorer is free: signup, or the app when signed in.
 */
export function planHref(plan: Plan, cycle: BillingCycle, signedIn: boolean) {
  if (plan.id === "explorer") return signedIn ? "/explore" : "/signup"
  const checkout = `/checkout?plan=${plan.id}&billing=${cycle}`
  return signedIn ? checkout : `/signup?next=${encodeURIComponent(checkout)}`
}

/** Feature comparison: values are [Explorer, Pro, Team]. */
export type ComparisonValue = boolean | string | { soon: true }
const SOON = { soon: true } as const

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
      { label: "Browse 250+ curated APIs", values: [true, true, true] },
      { label: "Direct “Get API Key” links", values: [true, true, true] },
      {
        label: "Filter by category, language, protocol and pricing",
        values: [true, true, true],
      },
      {
        label: "Package-manager-aware install snippets",
        values: [true, true, true],
      },
      {
        label: "Saved APIs (favorites)",
        values: ["Unlimited", "Unlimited", "Unlimited"],
      },
    ],
  },
  {
    group: "AI Workspace",
    rows: [
      {
        label: "AI model",
        values: [
          AI_MODEL_LABELS.free,
          AI_MODEL_LABELS.paid,
          AI_MODEL_LABELS.paid,
        ],
      },
      {
        label: "AI project chats",
        values: [`${EXPLORER_PROJECT_LIMIT}`, "Unlimited", "Unlimited"],
      },
      {
        label: "AI messages",
        values: [
          `${EXPLORER_DAILY_MESSAGES} / day`,
          "Higher limits",
          "Higher limits",
        ],
      },
      {
        label: "Stack recommendations from our catalog + the web",
        values: [true, true, true],
      },
      { label: "Long, detailed answers", values: [false, true, true] },
    ],
  },
  {
    group: "Agent tooling",
    rows: [
      {
        label: "1-click agent setup prompts (Cursor, Claude Code, Windsurf)",
        values: ["Within daily limit", "Higher limits", "Higher limits"],
      },
      {
        label: "MCP server & Agent Skills detection",
        values: [false, SOON, SOON],
      },
    ],
  },
  {
    group: "Team & support",
    rows: [
      { label: "Developer seats", values: ["1", "1", `Up to ${TEAM_SEATS}`] },
      {
        label: "Shared project stacks & team favorites",
        values: [false, false, SOON],
      },
      { label: "Priority API submission review", values: [false, true, true] },
      {
        label: "Featured API placement",
        values: [false, false, "1 / quarter"],
      },
      { label: "Priority support", values: [false, false, true] },
    ],
  },
]

export const PRICING_FAQ = [
  {
    question: "What do I get on the free plan?",
    answer: `Explorer is free forever. You can browse the whole catalog, use every “Get API Key” link and save favorites. You also get ${EXPLORER_PROJECT_LIMIT} AI project chats and ${EXPLORER_DAILY_MESSAGES} AI messages a day. Agent setup prompts count toward those messages. No credit card needed.`,
  },
  {
    question: "What happens when I hit the free AI limits?",
    answer: `You can keep browsing and reading your saved chats. Each message comes back 24 hours after you use it. To free a project slot, delete an old chat. Pro removes the project cap and raises the daily limits.`,
  },
  {
    question: "Which AI models power API Finder?",
    answer: `Explorer runs on Claude ${AI_MODEL_LABELS.free}, a fast model that keeps free answers quick. Pro and Team run on Claude ${AI_MODEL_LABELS.paid}, which has more room for long, detailed answers. Both use live web search alongside our catalog when they recommend a stack.`,
  },
  {
    question: "Can I cancel anytime?",
    answer:
      "Yes. You can cancel from Settings → Billing whenever you like. Paid features stay on until the end of your billing period, then your account moves back to Explorer. Plan changes are prorated automatically.",
  },
  {
    question: "How does yearly billing work?",
    answer: `Yearly plans are billed once a year and cost ${YEARLY_DISCOUNT * 100}% less than paying monthly. You can switch between monthly and yearly billing at any time from the billing portal.`,
  },
  {
    question: "How do API submissions work?",
    answer:
      "Anyone with an account can submit an API for free from the Submit page. We review every submission before it's listed. Pro and Team submissions go to the front of the queue. Team plans also include one Featured placement credit each quarter.",
  },
  {
    question: "Are Team seats available yet?",
    answer: `Not yet. Seat management for up to ${TEAM_SEATS} developers and shared project stacks are in development; those features are marked “Soon”. Until they ship, a Team plan includes everything in Pro, plus priority support and the Featured placement credit.`,
  },
]
