import { streamText } from "ai"
import { cookies } from "next/headers"
import { z } from "zod"

import { buildAgentPromptRequest, toolingCandidates } from "@/lib/ai/agent-prompt"
import { withPackageManager } from "@/lib/ai/context"
import { modelConfig } from "@/lib/ai/models"
import { consumeAiMessage, dailyLimitMessage, getUserPlan, isLimited } from "@/lib/ai/plan"
import { detectTooling } from "@/lib/apis/agent-tooling"
import { toolingPromptSection } from "@/lib/apis/agent-tooling-config"
import { getChatMessages, getSessionRow, getStack, isUuid } from "@/lib/ai/queries"
import { chatContextSchema } from "@/lib/ai/schemas"
import { AGENT_PROMPT_SYSTEM } from "@/lib/ai/system-prompt"
import { getCurrentUser } from "@/lib/auth/dal"
import { rateLimit, tooManyRequests } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

/**
 * POST /api/agent-prompt — turn a project chat into a copy-pasteable setup
 * prompt for AI coding agents (Cursor, Claude Code, Windsurf, Bolt…).
 *
 * Uses the chat's Project Stack when it has APIs; otherwise the model picks
 * the best combination from what was discussed. Streams plain text and saves
 * the result on the chat. Counts as one message against the free daily limit.
 */

export const maxDuration = 300

const bodySchema = z.object({
  chatId: z.string().refine(isUuid, "Invalid chat id"),
  context: chatContextSchema,
})

function jsonError(
  status: number,
  error: string,
  code?: string,
  extra?: Record<string, unknown>
) {
  return Response.json({ error, ...(code ? { code } : {}), ...extra }, { status })
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return jsonError(401, "Log in to use the AI Workspace.")

  const limited = await rateLimit("aiGenerate", user.id)
  if (!limited.ok) return tooManyRequests(limited.retryAfter)

  let body: z.infer<typeof bodySchema>
  try {
    body = bodySchema.parse(await request.json())
  } catch {
    return jsonError(400, "Invalid request.")
  }
  const context = withPackageManager(body.context)

  const session = await getSessionRow(body.chatId)
  if (!session) {
    return jsonError(
      400,
      "Describe your project in the chat first, then generate a setup prompt.",
      "EMPTY_CHAT"
    )
  }
  const [messages, stack] = await Promise.all([
    getChatMessages(session.id),
    getStack(session.id),
  ])
  if (!messages.some((m) => m.role === "assistant")) {
    return jsonError(
      400,
      "Describe your project in the chat first, then generate a setup prompt.",
      "EMPTY_CHAT"
    )
  }

  const plan = await getUserPlan()
  const consumed = await consumeAiMessage(plan, "agent_prompt")
  if (!consumed.ok) {
    if (consumed.unavailable) {
      return jsonError(503, "We couldn't check your usage right now. Try again in a moment.")
    }
    return jsonError(
      429,
      dailyLimitMessage(plan),
      isLimited(plan) ? "DAILY_LIMIT_REACHED" : "FAIR_USE_LIMIT",
      { resetAt: consumed.resetAt }
    )
  }

  const config = modelConfig(plan)
  const supabase = createClient(await cookies())
  // MCP server & Agent Skills detection is a paid-plan feature.
  const detected = isLimited(plan) ? [] : detectTooling(toolingCandidates(messages, stack))
  const tooling = detected.length ? toolingPromptSection(detected) : undefined

  const result = streamText({
    model: config.model,
    instructions: AGENT_PROMPT_SYSTEM,
    prompt: buildAgentPromptRequest({
      messages,
      stack,
      context,
      seedContext: session.seedContext,
      tooling,
    }),
    maxOutputTokens: config.agentPromptTokens,
    providerOptions: {
      anthropic: config.paid
        ? { thinking: { type: "adaptive" }, effort: "low", fallbacks: "default" }
        : // Free plan: no thinking, so the token cap goes to the prompt itself.
          { thinking: { type: "disabled" }, effort: "low" },
    },
    abortSignal: request.signal,
    onFinish: async ({ text, finishReason }) => {
      if (!text.trim() || finishReason === "error") return
      const { error } = await supabase
        .from("chat_sessions")
        .update({ agent_prompt: text, agent_prompt_at: new Date().toISOString() })
        .eq("id", session.id)
      if (error) console.error("[api/agent-prompt] saving failed", error)
    },
    onError: ({ error }) => {
      console.error("[api/agent-prompt]", error)
    },
  })

  return result.toTextStreamResponse({
    headers: { "Cache-Control": "no-store" },
  })
}
