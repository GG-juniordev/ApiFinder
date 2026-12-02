"use client"

import { memo } from "react"
import { Globe, Loader2, Search, ShieldAlert } from "lucide-react"

import { ContextRequest } from "@/components/ai/context-request"
import { Markdown } from "@/components/ai/markdown"
import type {
  AddToStack,
  RemoveFromStack,
} from "@/components/ai/recommendation-card"
import { RecommendationSet } from "@/components/ai/recommendation-set"
import Icon from "@/components/ui/Icon"
import type { ChatContext, ChatUIMessage } from "@/lib/ai/schemas"
import { cn } from "@/lib/utils"

type Part = ChatUIMessage["parts"][number]

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}

function WebSearchStatus({
  part,
}: {
  part: Extract<Part, { type: "tool-web_search" }>
}) {
  const done =
    part.state === "output-available" || part.state === "output-error"
  const query = part.input?.query
  return (
    <div className="my-2 inline-flex max-w-full items-center gap-2 rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
      {done ? (
        <Search aria-hidden="true" className="size-3.5 shrink-0" />
      ) : (
        <Loader2
          aria-hidden="true"
          className="size-3.5 shrink-0 animate-spin text-sky-500"
        />
      )}
      <span className="truncate">
        {done ? "Searched the web" : "Searching the web"}
        {query ? (
          <>
            {" for "}
            <span className="font-medium text-foreground">“{query}”</span>
          </>
        ) : (
          "…"
        )}
      </span>
    </div>
  )
}

export type MessageActions = {
  context: ChatContext
  onContextChange: (next: ChatContext) => void
  /** Id of the tool call the user can still answer, if any. */
  answerableToolCallId: string | null
  onAnswerContext: (toolCallId: string, answer: ChatContext) => void
  isInStack: (name: string) => boolean
  onAdd: AddToStack
  onRemove: RemoveFromStack
}

function UserMessage({ message }: { message: ChatUIMessage }) {
  const text = message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("")
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-sky-500/10 px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap text-foreground ring-1 ring-sky-500/20 ring-inset">
        {text}
      </div>
    </div>
  )
}

/** Tool parts a reply is meant to open with (see the system prompt). */
const LEADING_TOOLS = new Set([
  "tool-recommendApis",
  "tool-requestProjectContext",
  "tool-web_search",
])
/** Longer lead-ins are real content, not narration, and are always shown. */
const MAX_HIDDEN_LEAD_IN = 400

/**
 * Text before the reply's first tool call. Replies should open with the tool
 * call itself, so a short lead-in there is the model thinking out loud
 * ("The developer has given…, I'll start with…"). It's hidden as a safety
 * net; the prompt asks for no preamble in the first place.
 */
function leadInToHide(parts: Part[]): Set<number> {
  const firstTool = parts.findIndex((part) => LEADING_TOOLS.has(part.type))
  if (firstTool <= 0) return new Set()
  const textIndexes = parts
    .slice(0, firstTool)
    .flatMap((part, i) => (part.type === "text" ? [i] : []))
  const length = textIndexes.reduce(
    (sum, i) =>
      sum + ((parts[i] as Extract<Part, { type: "text" }>).text?.length ?? 0),
    0
  )
  return length <= MAX_HIDDEN_LEAD_IN ? new Set(textIndexes) : new Set()
}

function AssistantMessage({
  message,
  actions,
}: {
  message: ChatUIMessage
  actions: MessageActions
}) {
  const hiddenLeadIn = leadInToHide(message.parts)
  const sources = message.parts.filter(
    (part): part is Extract<Part, { type: "source-url" }> =>
      part.type === "source-url"
  )
  const uniqueSources = sources.filter(
    (source, i) => sources.findIndex((s) => s.url === source.url) === i
  )
  const refused = message.metadata?.finishReason === "content-filter"

  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border bg-card">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        {message.parts.map((part, index) => {
          switch (part.type) {
            case "text":
              return part.text && !hiddenLeadIn.has(index) ? (
                <Markdown key={index} text={part.text} />
              ) : null
            case "tool-recommendApis":
              return (
                <RecommendationSet
                  key={part.toolCallId}
                  part={part}
                  isInStack={actions.isInStack}
                  onAdd={actions.onAdd}
                  onRemove={actions.onRemove}
                />
              )
            case "tool-requestProjectContext":
              return (
                <ContextRequest
                  key={part.toolCallId}
                  part={part}
                  value={actions.context}
                  answerable={actions.answerableToolCallId === part.toolCallId}
                  onChange={actions.onContextChange}
                  onSubmit={actions.onAnswerContext}
                />
              )
            case "tool-web_search":
              return <WebSearchStatus key={part.toolCallId} part={part} />
            default:
              return null
          }
        })}

        {refused && (
          <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldAlert aria-hidden="true" className="size-4" />
            This response was stopped by a safety filter. Try rephrasing your
            request.
          </p>
        )}

        {uniqueSources.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-muted-foreground">Sources</span>
            {uniqueSources.slice(0, 8).map((source) => (
              <a
                key={source.sourceId}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                title={source.title ?? source.url}
                className="inline-flex h-6 max-w-48 items-center gap-1 rounded-full border bg-background px-2 text-[11px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <Globe aria-hidden="true" className="size-3 shrink-0" />
                <span className="truncate">{hostOf(source.url)}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export const ChatMessage = memo(function ChatMessage({
  message,
  actions,
}: {
  message: ChatUIMessage
  actions: MessageActions
}) {
  return message.role === "user" ? (
    <UserMessage message={message} />
  ) : (
    <AssistantMessage message={message} actions={actions} />
  )
})

/** "Thinking…" row shown while waiting for the first visible output. */
export function ThinkingIndicator({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)} role="status">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border bg-card">
        <Icon className="size-4" />
      </span>
      <span className="flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 rounded-full bg-sky-500 motion-safe:animate-pulse"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </span>
      <span className="text-sm text-muted-foreground">Thinking…</span>
    </div>
  )
}
