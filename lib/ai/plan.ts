import { cache } from "react"
import { cookies } from "next/headers"

import {
  EXPLORER_DAILY_MESSAGES,
  EXPLORER_PROJECT_LIMIT,
  type PlanId,
} from "@/lib/pricing"
import { createClient } from "@/lib/supabase/server"

const PLAN_IDS = new Set<PlanId>(["explorer", "pro", "team"])

/**
 * The signed-in user's plan. A missing row (or any error) means Explorer.
 * Cached per request: the app shell (navbar) and the page share one query.
 */
export const getUserPlan = cache(async function getUserPlan(): Promise<PlanId> {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase
    .from("user_plans")
    .select("plan")
    .maybeSingle()
  if (error || !data) return "explorer"
  const plan = (data as { plan: string }).plan as PlanId
  return PLAN_IDS.has(plan) ? plan : "explorer"
})

export function isLimited(plan: PlanId) {
  return plan === "explorer"
}

export type Usage = {
  /** Saved project chats. `limit: null` = unlimited. */
  projects: { limit: number | null; used: number }
  /** AI messages in the last 24 hours. `limit: null` = unlimited. */
  daily: {
    limit: number | null
    used: number
    remaining: number | null
    /** When the oldest counted message expires (ISO), if any. */
    resetAt: string | null
  }
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Current AI Workspace usage against the plan's limits. */
export async function getUsage(plan: PlanId): Promise<Usage> {
  const limited = isLimited(plan)
  const supabase = createClient(await cookies())
  const since = new Date(Date.now() - DAY_MS).toISOString()

  const [projects, events] = await Promise.all([
    supabase.from("chat_sessions").select("id", { count: "exact", head: true }),
    limited
      ? supabase
          .from("ai_usage_events")
          .select("created_at")
          .gt("created_at", since)
          .order("created_at", { ascending: true })
          .limit(EXPLORER_DAILY_MESSAGES + 5)
      : Promise.resolve({ data: [] as { created_at: string }[], error: null }),
  ])

  const used = events.error ? 0 : (events.data?.length ?? 0)
  const oldest = events.data?.[0]?.created_at
  return {
    projects: {
      limit: limited ? EXPLORER_PROJECT_LIMIT : null,
      used: projects.count ?? 0,
    },
    daily: {
      limit: limited ? EXPLORER_DAILY_MESSAGES : null,
      used,
      remaining: limited ? Math.max(0, EXPLORER_DAILY_MESSAGES - used) : null,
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
 * Count one AI request against the caller's daily allowance (atomically, in
 * the database). Paid plans are recorded but never blocked. If the usage
 * function isn't migrated yet, requests are allowed; any other failure
 * blocks free users (cost protection) and lets paid users through.
 */
export async function consumeAiMessage(
  plan: PlanId,
  kind: "message" | "agent_prompt"
): Promise<ConsumeResult> {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase.rpc("consume_ai_message", {
    p_kind: kind,
    p_limit: isLimited(plan) ? EXPLORER_DAILY_MESSAGES : null,
  })
  if (error) {
    console.error("[ai] consume_ai_message failed", error)
    // PGRST202: function not found (migration 20261124000400 not applied).
    if (error.code === "PGRST202" || !isLimited(plan))
      return { ok: true, used: 0 }
    return { ok: false, used: 0, resetAt: null, unavailable: true }
  }
  const row = (Array.isArray(data) ? data[0] : data) as
    { allowed: boolean; used: number; reset_at: string | null } | undefined
  if (!row || row.allowed) return { ok: true, used: row?.used ?? 0 }
  return { ok: false, used: row.used, resetAt: row.reset_at }
}
