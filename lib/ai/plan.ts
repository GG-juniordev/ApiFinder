import { cache } from "react"
import { cookies } from "next/headers"

import {
  EXPLORER_DAILY_MESSAGES,
  EXPLORER_PROJECT_LIMIT,
  PRO_DAILY_MESSAGES,
  dailyMessageLimit,
  type PlanId,
} from "@/lib/pricing"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

const PLAN_IDS = new Set<PlanId>(["explorer", "pro", "team"])
const PLAN_RANK: Record<PlanId, number> = { explorer: 0, pro: 1, team: 2 }

/**
 * The plan the user pays for themselves (their own `user_plans` row). A
 * missing row (or any error) means Explorer.
 */
export const getOwnPlan = cache(async function getOwnPlan(): Promise<PlanId> {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase
    .from("user_plans")
    .select("plan")
    .maybeSingle()
  if (error || !data) return "explorer"
  const plan = (data as { plan: string }).plan as PlanId
  return PLAN_IDS.has(plan) ? plan : "explorer"
})

/**
 * 'team' when the user is a member of a team whose owner's Team
 * subscription is active, else null (also before the teams migration).
 */
export const getTeamPlan = cache(
  async function getTeamPlan(): Promise<PlanId | null> {
    const supabase = createClient(await cookies())
    const { data, error } = await supabase.rpc("my_team_plan")
    if (error || data !== "team") return null
    return "team"
  }
)

/**
 * The signed-in user's effective plan: their own, or the Team plan they get
 * through a team seat, whichever is higher. Cached per request: the app
 * shell (navbar) and the page share the queries.
 */
export const getUserPlan = cache(async function getUserPlan(): Promise<PlanId> {
  const [own, team] = await Promise.all([getOwnPlan(), getTeamPlan()])
  return team && PLAN_RANK[team] > PLAN_RANK[own] ? team : own
})

export function isLimited(plan: PlanId) {
  return plan === "explorer"
}

export type Usage = {
  /** True on Explorer: free-plan counters, banners and upgrade prompts. */
  free: boolean
  /** Saved project chats. `limit: null` = unlimited. */
  projects: { limit: number | null; used: number }
  /**
   * AI messages in the last 24 hours against the plan's allowance (the free
   * limit, or the paid fair-use cap).
   */
  daily: {
    limit: number
    used: number
    remaining: number
    /** When the oldest counted message expires (ISO), if any. */
    resetAt: string | null
  }
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Current AI Workspace usage against the plan's limits. */
export async function getUsage(plan: PlanId): Promise<Usage> {
  const limited = isLimited(plan)
  const dailyLimit = dailyMessageLimit(plan)
  const supabase = createClient(await cookies())
  const since = new Date(Date.now() - DAY_MS).toISOString()

  const [projects, events] = await Promise.all([
    supabase.from("chat_sessions").select("id", { count: "exact", head: true }),
    // Count in the database; fetch only the oldest row (for the reset time).
    supabase
      .from("ai_usage_events")
      .select("created_at", { count: "exact" })
      .gt("created_at", since)
      .order("created_at", { ascending: true })
      .limit(1),
  ])

  const used = events.error ? 0 : (events.count ?? 0)
  const oldest = events.data?.[0]?.created_at
  return {
    free: limited,
    projects: {
      limit: limited ? EXPLORER_PROJECT_LIMIT : null,
      used: projects.count ?? 0,
    },
    daily: {
      limit: dailyLimit,
      used,
      remaining: Math.max(0, dailyLimit - used),
      resetAt: oldest
        ? new Date(new Date(oldest).getTime() + DAY_MS).toISOString()
        : null,
    },
  }
}

export type ConsumeResult =
  | { ok: true; used: number }
  | { ok: false; used: number; resetAt: string | null; unavailable?: true }

/**
 * Count one AI request against the caller's rolling 24-hour allowance
 * (atomically, in the database): the free limit on Explorer, the fair-use
 * cap on paid plans (lib/pricing.ts dailyMessageLimit). If the usage check
 * fails, free users are blocked (cost protection) and paid users let through.
 */
export async function consumeAiMessage(
  plan: PlanId,
  kind: "message" | "agent_prompt"
): Promise<ConsumeResult> {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase.rpc("consume_ai_message", {
    p_kind: kind,
    p_limit: dailyMessageLimit(plan),
  })
  if (error) {
    console.error("[ai] consume_ai_message failed", error)
    if (!isLimited(plan)) return { ok: true, used: 0 }
    return { ok: false, used: 0, resetAt: null, unavailable: true }
  }
  const row = (Array.isArray(data) ? data[0] : data) as
    { allowed: boolean; used: number; reset_at: string | null } | undefined
  if (!row || row.allowed) return { ok: true, used: row?.used ?? 0 }
  return { ok: false, used: row.used, resetAt: row.reset_at }
}

/**
 * Give back a message that was counted but produced nothing (the model call
 * failed before any output, or the chat couldn't be created). Service-role
 * RPC (users must not be able to refund themselves). Best effort.
 */
export async function refundAiMessage(
  userId: string,
  kind: "message" | "agent_prompt"
) {
  try {
    const { error } = await createAdminClient().rpc("refund_ai_message", {
      p_user: userId,
      p_kind: kind,
    })
    if (error) console.error("[ai] refund_ai_message failed", error)
  } catch (error) {
    console.error("[ai] refund_ai_message failed", error)
  }
}

/** 429 body for an exhausted allowance: free limit or paid fair-use cap. */
export function dailyLimitMessage(plan: PlanId) {
  return isLimited(plan)
    ? `You've used today's ${EXPLORER_DAILY_MESSAGES} free AI messages. They come back 24 hours after use, or upgrade to Pro for up to ${PRO_DAILY_MESSAGES} messages a day.`
    : `You've reached the fair-use limit of ${dailyMessageLimit(plan)} AI messages in 24 hours. Messages come back 24 hours after use.`
}
