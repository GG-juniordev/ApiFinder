import { anthropic, type AnthropicLanguageModelOptions } from "@ai-sdk/anthropic"
import type { StopCondition, ToolSet } from "ai"

import { AI_MODEL_LABELS, type PlanId } from "@/lib/pricing"

/**
 * Which Claude model answers for each plan, and the guardrails around it.
 *
 * - Explorer (free): Claude Haiku 5.5 with tight output caps (cost protection).
 * - Pro / Team: Claude Sonnet 5.5 with room for long answers, and server-side
 *   refusal fallbacks.
 */

export type ModelInfo = { id: string; label: string }

export const MODEL_BY_PLAN: Record<PlanId, ModelInfo> = {
  explorer: { id: "claude-haiku-5-5", label: AI_MODEL_LABELS.free },
  pro: { id: "claude-sonnet-5-5", label: AI_MODEL_LABELS.paid },
  team: { id: "claude-sonnet-5-5", label: AI_MODEL_LABELS.paid },
}

/** Cheap model for chat titles, whatever the plan. */
export const TITLE_MODEL = "claude-haiku-5-5"

type Limits = {
  /** Output cap for each model call (one step of a reply). */
  maxOutputTokens: number
  /** Output budget for a whole reply across its steps (tool loop). */
  turnOutputTokens: number
  maxSteps: number
  /** Output cap for a generated coding-agent setup prompt. */
  agentPromptTokens: number
}

const LIMITS: Record<"free" | "paid", Limits> = {
  free: {
    maxOutputTokens: 2_000,
    turnOutputTokens: 8_000,
    maxSteps: 6,
    agentPromptTokens: 6_000,
  },
  paid: {
    maxOutputTokens: 32_000,
    turnOutputTokens: 96_000,
    maxSteps: 8,
    agentPromptTokens: 24_000,
  },
}

export function modelConfig(plan: PlanId) {
  const info = MODEL_BY_PLAN[plan]
  const paid = plan !== "explorer"
  const limits = LIMITS[paid ? "paid" : "free"]

  const baseOptions = {
    // Adaptive thinking; replayed thinking blocks that no longer match their
    // prefix (e.g. after the catalog changed) are dropped instead of failing
    // the request.
    thinking: {
      type: "adaptive",
      blockBinding: { prefixMismatchBehavior: "drop_block" },
    },
    // Cache the conversation prefix automatically (the catalog block also
    // carries its own breakpoint so new chats reuse it).
    cacheControl: { type: "ephemeral" },
  } as const satisfies AnthropicLanguageModelOptions

  // Free: thinking off (Haiku 5.5 allows it at effort high or below) and one
  // tool call per step, so the whole 2k-token cap per call goes to the
  // visible answer: even low-effort thinking alone can use ~2k tokens and
  // truncate a recommendation set.
  const freeOptions = {
    thinking: { type: "disabled" },
    effort: "low",
    disableParallelToolUse: true,
    cacheControl: { type: "ephemeral" },
  } as const satisfies AnthropicLanguageModelOptions

  // Sonnet 5.5: on a safety decline, the API re-runs the request on a
  // fallback model chosen by refusal category. Haiku 5.5 has no server-side
  // fallback.
  const paidOptions = {
    ...baseOptions,
    effort: "medium",
    fallbacks: "default",
  } as const satisfies AnthropicLanguageModelOptions

  // Dynamic-filtering web search (20260209) is supported on Sonnet 5.5; Haiku
  // 5.5 uses the basic version.
  const webSearch = paid
    ? anthropic.tools.webSearch_20260209({ maxUses: 5 })
    : anthropic.tools.webSearch_20250305({ maxUses: 2 })

  return {
    info,
    paid,
    model: anthropic(info.id),
    providerOptions: { anthropic: paid ? paidOptions : freeOptions },
    webSearch,
    ...limits,
  }
}

/** Stop the tool loop once a reply has used its output-token budget. */
export function outputBudgetReached<TOOLS extends ToolSet>(
  budget: number
): StopCondition<TOOLS> {
  return ({ steps }) =>
    steps.reduce((sum, step) => sum + (step.usage.outputTokens ?? 0), 0) >= budget
}
