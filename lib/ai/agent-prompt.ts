import type { ChatContext } from "@/lib/ai/context"
import type { ChatUIMessage } from "@/lib/ai/schemas"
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

function transcript(messages: ChatUIMessage[]) {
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

export function buildAgentPromptRequest({
  messages,
  stack,
  context,
  seedContext,
}: {
  messages: ChatUIMessage[]
  stack: StackItem[]
  context: ChatContext
  seedContext: string | null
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

  if (seedContext) parts.push(`# Chat started from this API\n${seedContext}`)
  parts.push(`# Conversation\n${transcript(messages)}`)
  parts.push(
    "Write the coding-agent setup prompt now. Install commands must use the developer's package manager; where the commands above use a different one, convert them."
  )
  return parts.join("\n\n")
}
