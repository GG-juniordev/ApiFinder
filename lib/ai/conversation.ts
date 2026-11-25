import { convertToModelMessages, type ModelMessage, type ToolSet } from "ai"

import {
  EMPTY_CONTEXT,
  sameContext,
  type ChatContext,
  type ChatUIMessage,
} from "@/lib/ai/schemas"
import { contextNote } from "@/lib/ai/system-prompt"

/**
 * Turns stored UI messages into model messages.
 *
 * Claude's thinking blocks are only valid while everything before them stays
 * byte-identical, so this is a pure function of the stored messages: the
 * same history always produces the same request. Context changes are
 * appended as mid-conversation system messages after the user message they
 * apply to; nothing earlier is ever rewritten.
 */

const CONTEXT_TOOL = "tool-requestProjectContext"

function userText(message: ChatUIMessage) {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join(" ")
}

/**
 * A context question the user answered by typing instead of clicking the
 * chips leaves a tool call without a result, which the API rejects. Give it
 * a result derived from the next user message's context. That only appends a
 * tool_result after the tool_use, so earlier bytes are unchanged.
 */
function answerPendingContextRequests(
  messages: ChatUIMessage[]
): ChatUIMessage[] {
  return messages.map((message, index) => {
    if (message.role !== "assistant") return message
    const next = messages.slice(index + 1).find((m) => m.role === "user")
    if (!next) return message
    const answer: ChatContext = next.metadata?.context ?? EMPTY_CONTEXT
    let changed = false
    const parts = message.parts.map((part) => {
      if (part.type !== CONTEXT_TOOL || part.state !== "input-available")
        return part
      changed = true
      return { ...part, state: "output-available" as const, output: answer }
    })
    return changed ? ({ ...message, parts } as ChatUIMessage) : message
  })
}

/**
 * Apply the browser's answers to pending context questions onto the stored
 * assistant message. Everything else comes from the stored copy, so the
 * client can't rewrite (or accidentally perturb) the history.
 */
export function mergeContextAnswers(
  stored: ChatUIMessage,
  fromClient: ChatUIMessage
): ChatUIMessage {
  const answers = new Map<string, unknown>()
  for (const part of fromClient.parts) {
    if (part.type === CONTEXT_TOOL && part.state === "output-available") {
      answers.set(part.toolCallId, part.output)
    }
  }
  return {
    ...stored,
    parts: stored.parts.map((part) => {
      if (part.type !== CONTEXT_TOOL || part.state !== "input-available") return part
      if (!answers.has(part.toolCallId)) return part
      return {
        ...part,
        state: "output-available" as const,
        output: answers.get(part.toolCallId) as ChatContext,
      }
    }),
  } as ChatUIMessage
}

export async function toModelMessages(
  stored: ChatUIMessage[],
  tools: ToolSet,
  seedContext: string | null
): Promise<ModelMessage[]> {
  const messages = answerPendingContextRequests(stored)
  const out: ModelMessage[] = []
  let known: ChatContext | null = null

  for (const [index, message] of messages.entries()) {
    const converted = await convertToModelMessages([message], {
      tools,
      ignoreIncompleteToolCalls: true,
    })
    out.push(...converted)

    if (message.role === "assistant") {
      // Choices made through the chips arrive as tool output.
      for (const part of message.parts) {
        if (part.type === CONTEXT_TOOL && part.state === "output-available") {
          known = part.output
        }
      }
      continue
    }

    // A mid-conversation system message must be last or followed by an
    // assistant turn. If this user message got no reply (the next message
    // is another user message), let the next one carry the note.
    const following = messages[index + 1]
    const answered = !following || following.role === "assistant"

    if (message.role === "user" && answered && userText(message).trim()) {
      const context = message.metadata?.context ?? known ?? EMPTY_CONTEXT
      const first = known === null
      if (first || !sameContext(context, known!)) {
        out.push({
          role: "system",
          content: contextNote(context, {
            seedContext: first ? seedContext : null,
          }),
        })
        known = context
      }
    }
  }
  return out
}

/** First user message, cleaned up as a provisional chat title. */
export function provisionalTitle(message: ChatUIMessage) {
  const text = userText(message).replace(/\s+/g, " ").trim()
  if (!text) return "New project chat"
  return text.length > 60 ? `${text.slice(0, 57).trimEnd()}…` : text
}

export { userText }
