"use server"

import { getUserPlan, isLimited } from "@/lib/ai/plan"
import { getStack, isUuid } from "@/lib/ai/queries"
import { detectTooling, type DetectedTooling } from "@/lib/apis/agent-tooling"
import { getCurrentUser } from "@/lib/auth/dal"
import { limitAccount } from "@/lib/rate-limit"

export type StackToolingResult =
  | { ok: true; locked: false; apis: DetectedTooling[] }
  /** Explorer: what Pro would show, without the details. */
  | { ok: true; locked: true; apis: number; mcpServers: number; skillRepos: number }
  | { ok: false; error: string }

const MAX_SKILLS = 12

/**
 * Official MCP servers and Agent Skills for a chat's Project Stack (a Pro and
 * Team feature). The stack is read from the database, scoped to the caller.
 */
export async function getStackTooling(chatId: string): Promise<StackToolingResult> {
  if (!isUuid(chatId)) return { ok: false, error: "Invalid chat." }
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Log in to use the AI Workspace." }
  const limited = await limitAccount(user.id)
  if (limited) return { ok: false, error: limited }

  const [plan, stack] = await Promise.all([getUserPlan(), getStack(chatId)])
  const apis = detectTooling(stack)

  if (isLimited(plan)) {
    return {
      ok: true,
      locked: true,
      apis: apis.length,
      mcpServers: apis.reduce((n, a) => n + a.mcp.length, 0),
      skillRepos: apis.reduce((n, a) => n + a.skills.length, 0),
    }
  }

  // Keep the payload small: the dialog lists skill names, not full bodies.
  return {
    ok: true,
    locked: false,
    apis: apis.map((api) => ({
      ...api,
      skills: api.skills.map((repo) => ({
        ...repo,
        skills: repo.skills
          .slice(0, MAX_SKILLS)
          .map((s) => ({ name: s.name, description: s.description.slice(0, 160) })),
      })),
    })),
  }
}
