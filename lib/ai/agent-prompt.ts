import type { ChatContext } from "@/lib/ai/context"
import type { ChatUIMessage, EnrichedOption } from "@/lib/ai/schemas"
import { describeContext } from "@/lib/ai/system-prompt"
import type { StackItem } from "@/lib/ai/types"

/**
 * Builds the request for a coding-agent setup prompt from a project chat:
 * the developer's constraints, their Project Stack (or, when it is empty, an
 * instruction to pick the best combination from what was discussed) and a
 * compact transcript of the conversation.
 */

const MAX_TRANSCRIPT_CHARS = 40_000
const MAX_TEXT_CHARS = 2_500

function clip(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max)}…` : text
}

export function transcript(messages: ChatUIMessage[]) {
  const lines: string[] = []
  for (const message of messages) {
    for (const part of message.parts) {
      if (part.type === "text" && part.text.trim()) {
        const who = message.role === "user" ? "Developer" : "Assistant"
        lines.push(`${who}: ${clip(part.text.trim(), MAX_TEXT_CHARS)}`)
      } else if (part.type === "tool-recommendApis" && part.state === "output-available") {
        lines.push(`Assistant recommended for "${part.output.requirement}":`)
        for (const o of part.output.options) {
          lines.push(
            `  - ${o.name} [${o.label ?? o.tier}; ${o.source === "catalog" ? "API Finder catalog" : "external"}] ${o.pricingSummary} · docs: ${o.docsUrl} · install: ${o.install.command}`
          )
        }
      } else if (
        part.type === "tool-requestProjectContext" &&
        part.state === "output-available"
      ) {
        lines.push(`Developer chose: ${describeContext(part.output)}`)
      }
    }
  }
  // Keep the most recent part of very long chats.
  let text = lines.join("\n")
  if (text.length > MAX_TRANSCRIPT_CHARS) {
    text = `[earlier conversation omitted]\n${text.slice(-MAX_TRANSCRIPT_CHARS)}`
  }
  return text
}

function stackSection(stack: StackItem[]) {
  return stack
    .map(
      (item) =>
        `- ${item.name} (${item.source === "catalog" ? "API Finder catalog" : "external"}; ${item.pricingNote ?? item.tier}) · docs: ${item.docsUrl}${item.installCommand ? ` · install: ${item.installCommand}` : ""}`
    )
    .join("\n")
}

/**
 * APIs whose official MCP servers / Agent Skills belong in the prompt: the
 * Project Stack, or (when it's empty) every API recommended in the chat; the
 * model then keeps only the ones for the APIs it picks.
 */
export function toolingCandidates(messages: ChatUIMessage[], stack: StackItem[]) {
  if (stack.length) return stack
  return recommendedOptions(messages).map((o) => ({
    slug: o.slug,
    domain: o.domain ?? null,
    name: o.name,
    logoUrl: o.logoUrl,
  }))
}

/**
 * Every API recommended in the chat, with the requirement it was offered
 * for, deduped by catalog slug or name (the latest recommendation wins).
 */
export function recommendedOptions(messages: ChatUIMessage[]) {
  const byKey = new Map<string, EnrichedOption & { requirement: string }>()
  for (const message of messages) {
    for (const part of message.parts) {
      if (part.type !== "tool-recommendApis" || part.state !== "output-available") continue
      for (const option of part.output.options) {
        const key = option.slug ?? option.name.trim().toLowerCase()
        byKey.delete(key)
        byKey.set(key, { ...option, requirement: part.output.requirement })
      }
    }
  }
  return [...byKey.values()]
}

export function buildAgentPromptRequest({
  messages,
  stack,
  context,
  seedContext,
  tooling,
}: {
  messages: ChatUIMessage[]
  stack: StackItem[]
  context: ChatContext
  seedContext: string | null
  /** Official MCP servers & Agent Skills (paid plans); see agent-tooling-config. */
  tooling?: string
}) {
  const parts = [`# Developer constraints\n${describeContext(context)}`]

  if (stack.length) {
    parts.push(
      `# Project Stack (the APIs the developer chose)\nBuild the setup prompt around exactly these APIs:\n${stackSection(stack)}`
    )
  } else {
    parts.push(
      `# Project Stack\nThe developer hasn't added any APIs to their stack yet. From the options discussed in the conversation below, pick the best-fitting API for each functional requirement, respecting their language, package manager and budget. Start the setup prompt's "APIs to integrate" section with the stack you chose and a one-line reason for each pick.`
    )
  }

  if (tooling) {
    parts.push(
      `# Agent tooling (detected)\n${stack.length ? "" : "Include only the entries for APIs you put in the stack.\n"}${tooling}`
    )
  }
  if (seedContext) parts.push(`# Chat started from this API\n${seedContext}`)
  parts.push(`# Conversation\n${transcript(messages)}`)
  parts.push(
    "Write the coding-agent setup prompt now. Install commands must use the developer's package manager; where the commands above use a different one, convert them."
  )
  return parts.join("\n\n")
}
