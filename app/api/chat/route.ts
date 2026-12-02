import { anthropic } from "@ai-sdk/anthropic"
import {
  APICallError,
  createIdGenerator,
  generateText,
  isStepCount,
  streamText,
  validateUIMessages,
} from "ai"
import { cookies } from "next/headers"
import { after } from "next/server"
import { z } from "zod"

import { catalogIndexText, getCatalog, seedContextText } from "@/lib/ai/catalog"
import {
  mergeContextAnswers,
  provisionalTitle,
  toModelMessages,
  userText,
} from "@/lib/ai/conversation"
import { withPackageManager } from "@/lib/ai/context"
import { TITLE_MODEL, modelConfig, outputBudgetReached } from "@/lib/ai/models"
import {
  consumeAiMessage,
  dailyLimitMessage,
  getUsage,
  getUserPlan,
  isLimited,
  refundAiMessage,
} from "@/lib/ai/plan"
import { getChatMessages, getSessionRow, isUuid } from "@/lib/ai/queries"
import {
  chatContextSchema,
  chatMetadataSchema,
  sameContext,
  type ChatUIMessage,
} from "@/lib/ai/schemas"
import { PERSONA, TITLE_PROMPT, catalogBlock } from "@/lib/ai/system-prompt"
import { buildTools } from "@/lib/ai/tools"
import { getApiBySlug } from "@/lib/apis/queries"
import { getCurrentUser } from "@/lib/auth/dal"
import { rateLimitAll, tooManyRequests } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

/**
 * POST /api/chat — one turn of an AI Workspace project chat.
 *
 * The client sends only the newest message; history is loaded from the
 * database (never trusted from the browser), and every message is persisted.
 */

export const maxDuration = 300

const MAX_TEXT_CHARS = 12_000

/**
 * Longest chat the model is sent (stored messages). The whole history goes
 * to the model every turn (prompt-cached), so cost grows with length; past
 * this, the user is asked to start a new project chat.
 */
const MAX_HISTORY_MESSAGES = 100

const bodySchema = z.object({
  id: z.string().refine(isUuid, "Invalid chat id"),
  message: z.object({
    id: z.string().min(1).max(100),
    role: z.enum(["user", "assistant"]),
    parts: z.array(z.unknown()).min(1).max(200),
    metadata: z.unknown().optional(),
  }),
  context: chatContextSchema,
  seedApiSlug: z.string().max(80).nullable().optional(),
})

function jsonError(
  status: number,
  error: string,
  code?: string,
  extra?: Record<string, unknown>
) {
  return Response.json({ error, ...(code ? { code } : {}), ...extra }, { status })
}

function projectLimitError(limit: number) {
  return jsonError(
    403,
    `The free plan includes ${limit} saved project chats. Delete an old project or upgrade to Pro for unlimited projects.`,
    "PROJECT_LIMIT_REACHED",
    { limit }
  )
}

function friendlyError(error: unknown) {
  console.error("[api/chat]", error)
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 429)
      return "Claude is getting a lot of requests right now. Wait a moment and try again."
    if (error.statusCode === 529 || error.statusCode === 503)
      return "Claude is temporarily overloaded. Try again in a few seconds."
    if (error.statusCode === 401 || error.statusCode === 403)
      return "The AI service isn't configured correctly. Please contact support."
    if (error.statusCode === 400)
      return "This conversation couldn't be processed. Try rephrasing, or start a new chat."
  }
  return "Something went wrong while generating a response. Try again."
}

async function generateTitle(sessionId: string, firstMessage: string) {
  try {
    const { text } = await generateText({
      model: anthropic(TITLE_MODEL),
      instructions: TITLE_PROMPT,
      prompt: firstMessage.slice(0, 1000),
      maxOutputTokens: 2000,
      providerOptions: { anthropic: { effort: "low" } },
    })
    const title = text
      .replace(/^["'\s]+|["'.\s]+$/g, "")
      .replace(/\s+/g, " ")
      .slice(0, 80)
    if (!title) return
    const supabase = createClient(await cookies())
    await supabase.from("chat_sessions").update({ title }).eq("id", sessionId)
  } catch (error) {
    // Keep the provisional title.
    console.error("[api/chat] title generation failed", error)
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return jsonError(401, "Log in to use the AI Workspace.")

  const limited = await rateLimitAll(["aiBurst", "aiHourly"], user.id)
  if (!limited.ok) return tooManyRequests(limited.retryAfter)

  let body: z.infer<typeof bodySchema>
  try {
    body = bodySchema.parse(await request.json())
  } catch {
    return jsonError(400, "Invalid request.")
  }
  const { id } = body
  const context = withPackageManager(body.context)

  const supabase = createClient(await cookies())
  const plan = await getUserPlan()
  const config = modelConfig(plan)

  // Server-stamped metadata: what the user had selected when sending.
  const incoming = {
    ...body.message,
    metadata:
      body.message.role === "user"
        ? { context }
        : (body.message.metadata ?? undefined),
  } as ChatUIMessage

  if (incoming.role === "user" && userText(incoming).length > MAX_TEXT_CHARS) {
    return jsonError(400, "That message is too long. Try a shorter one.")
  }

  // ---------------------------------------------------------------------------
  // Session: load, or create on the first message
  // ---------------------------------------------------------------------------
  let session = await getSessionRow(id)
  const isNew = !session

  // Free plan: saved-project limit (also enforced by a database trigger).
  if (!session) {
    if (incoming.role !== "user") return jsonError(400, "Invalid request.")
    if (isLimited(plan)) {
      const { projects } = await getUsage(plan)
      if (projects.limit !== null && projects.used >= projects.limit) {
        return projectLimitError(projects.limit)
      }
    }
  }

  // Free plan: daily message limit, checked (and counted) atomically before
  // anything reaches the model. Answering a context question continues the
  // same turn and isn't counted again.
  const counted = incoming.role === "user"
  if (counted) {
    const consumed = await consumeAiMessage(plan, "message")
    if (!consumed.ok) {
      if (consumed.unavailable) {
        return jsonError(503, "We couldn't check your usage right now. Try again in a moment.")
      }
      return jsonError(
        429,
        dailyLimitMessage(plan),
        // Paid fair-use cap: a plain error (no upgrade prompt).
        isLimited(plan) ? "DAILY_LIMIT_REACHED" : "FAIR_USE_LIMIT",
        { resetAt: consumed.resetAt }
      )
    }
  }
  /** Return the message counted above when this turn fails before output. */
  const refund = () => (counted ? refundAiMessage(user.id, "message") : undefined)

  if (!session) {
    const seedApi = body.seedApiSlug ? await getApiBySlug(body.seedApiSlug) : null
    const row = {
      id,
      title: provisionalTitle(incoming),
      language: context.language,
      budget: context.budget,
      package_manager: context.packageManager,
      seed_api_slug: seedApi?.slug ?? null,
      seed_context: seedApi ? seedContextText(seedApi) : null,
    }
    let { error } = await supabase.from("chat_sessions").insert(row)
    // PGRST204: package_manager column missing (migration 000400 not applied).
    if (error?.code === "PGRST204") {
      const { package_manager: _pm, ...legacy } = row
      void _pm
      ;({ error } = await supabase.from("chat_sessions").insert(legacy))
    }
    if (error?.message?.includes("PROJECT_LIMIT_REACHED")) {
      await refund()
      return projectLimitError((await getUsage(plan)).projects.limit ?? 0)
    }
    // 23505: the id exists but isn't readable, i.e. it belongs to someone else.
    if (error) {
      await refund()
      return jsonError(error.code === "23505" ? 404 : 500, "Couldn't start this chat.")
    }
    session = await getSessionRow(id)
    if (!session) {
      await refund()
      return jsonError(500, "Couldn't start this chat.")
    }

    after(generateTitle(id, userText(incoming)))
  } else if (
    !sameContext(context, {
      language: session.language,
      budget: session.budget,
      packageManager: session.packageManager,
    })
  ) {
    const { error } = await supabase
      .from("chat_sessions")
      .update({
        language: context.language,
        budget: context.budget,
        package_manager: context.packageManager,
      })
      .eq("id", id)
    if (error?.code === "PGRST204") {
      await supabase
        .from("chat_sessions")
        .update({ language: context.language, budget: context.budget })
        .eq("id", id)
    }
  }

  // ---------------------------------------------------------------------------
  // History: stored messages + the incoming one
  // ---------------------------------------------------------------------------
  const history = isNew ? [] : await getChatMessages(id)
  if (incoming.role === "user" && history.length >= MAX_HISTORY_MESSAGES) {
    await refund()
    return jsonError(
      400,
      "This project chat is getting long. Start a new project chat to keep answers fast and focused.",
      "CHAT_TOO_LONG"
    )
  }
  const existingIndex = history.findIndex((m) => m.id === incoming.id)
  // A known id means an update (client tool output) or a regenerate: keep
  // everything before it and drop what came after.
  const kept = existingIndex >= 0 ? history.slice(0, existingIndex) : history
  const dropped = existingIndex >= 0 ? history.slice(existingIndex + 1) : []
  if (existingIndex >= 0 && history[existingIndex].role !== incoming.role) {
    return jsonError(400, "Invalid request.")
  }
  // Assistant messages only come back to answer a context question. Keep the
  // stored copy (byte-identical history) and take just the answers.
  let next: ChatUIMessage = incoming
  if (incoming.role === "assistant") {
    if (existingIndex < 0) return jsonError(400, "Invalid request.")
    next = mergeContextAnswers(history[existingIndex], incoming)
    // Nothing answered: refuse, so this path can't be used for free turns.
    if (JSON.stringify(next.parts) === JSON.stringify(history[existingIndex].parts)) {
      return jsonError(400, "Invalid request.")
    }
  }

  const catalog = await getCatalog()
  const tools = buildTools(catalog, config.webSearch, context)

  let messages: ChatUIMessage[]
  try {
    messages = await validateUIMessages<ChatUIMessage>({
      messages: [...kept, next],
      tools,
      metadataSchema: chatMetadataSchema,
    })
  } catch (error) {
    console.error("[api/chat] invalid messages", error)
    await refund()
    return jsonError(400, "Invalid message.")
  }

  if (dropped.length) {
    await supabase
      .from("chat_messages")
      .delete()
      .eq("session_id", id)
      .in(
        "id",
        dropped.map((m) => m.id)
      )
  }
  const { error: saveError } = await supabase.from("chat_messages").upsert({
    id: next.id,
    session_id: id,
    role: next.role,
    parts: next.parts,
    metadata: next.metadata ?? null,
  })
  if (saveError) {
    await refund()
    return jsonError(500, "Couldn't save your message.")
  }

  // ---------------------------------------------------------------------------
  // Generate
  // ---------------------------------------------------------------------------
  const result = streamText({
    model: config.model,
    instructions: [
      { role: "system", content: PERSONA },
      {
        role: "system",
        content: catalogBlock(catalogIndexText(catalog)),
        providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
      },
    ],
    messages: await toModelMessages(messages, tools, session.seedContext),
    // Project-context notes are mid-conversation system messages. They are
    // only ever created server-side (clients can send user/assistant only).
    allowSystemInMessages: true,
    tools,
    // Step and output-token caps per reply (tight on the free plan).
    stopWhen: [isStepCount(config.maxSteps), outputBudgetReached(config.turnOutputTokens)],
    maxOutputTokens: config.maxOutputTokens,
    providerOptions: config.providerOptions,
    // Stop (or a closed tab) ends generation; the partial reply is saved.
    abortSignal: request.signal,
  })

  // Drain the stream server-side so `onEnd` (persistence) always runs.
  result.consumeStream()

  return result.toUIMessageStreamResponse<ChatUIMessage>({
    originalMessages: messages,
    generateMessageId: createIdGenerator({ prefix: "msg", size: 16 }),
    sendSources: true,
    messageMetadata: ({ part }) => {
      if (part.type === "start") return { model: config.info.id, plan }
      if (part.type === "finish") return { finishReason: part.finishReason }
      return undefined
    },
    onEnd: async ({ messages: final }) => {
      const response = final.at(-1)
      // Nothing generated (e.g. failed before the first token): don't save
      // an empty turn, and give the message back.
      if (
        !response ||
        response.role !== "assistant" ||
        !response.parts.some((p) => p.type !== "step-start")
      ) {
        await refund()
        return
      }
      const { error } = await supabase.from("chat_messages").upsert({
        id: response.id,
        session_id: id,
        role: "assistant",
        parts: response.parts,
        metadata: response.metadata ?? null,
      })
      if (error) console.error("[api/chat] saving response failed", error)
      await supabase
        .from("chat_sessions")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", id)
    },
    onError: friendlyError,
  })
}
