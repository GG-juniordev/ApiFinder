"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Layers,
  Loader2,
  RotateCcw,
  Sparkles,
  Terminal,
} from "lucide-react"

import { AgentToolingPanel } from "@/components/ai/agent-tooling-panel"
import { Modal } from "@/components/ui/modal"
import {
  budgetLabel,
  languageLabel,
  packageManagerInfo,
  type ChatContext,
} from "@/lib/ai/context"
import { cn } from "@/lib/utils"

// -----------------------------------------------------------------------------
// Generation state
// -----------------------------------------------------------------------------

export type AgentPromptState = {
  text: string
  status: "idle" | "streaming" | "done" | "error"
  error: string | null
  generatedAt: string | null
}

/**
 * Streams a coding-agent setup prompt from /api/agent-prompt. Generation
 * keeps going if the dialog is closed (the server saves the result).
 */
export function useAgentPrompt({
  chatId,
  saved,
  onLimit,
  onGenerated,
}: {
  chatId: string
  saved: { text: string; at: string | null } | null
  onLimit: (resetAt: string | null) => void
  onGenerated: () => void
}) {
  const [state, setState] = useState<AgentPromptState>(() => ({
    text: saved?.text ?? "",
    status: saved?.text ? "done" : "idle",
    error: null,
    generatedAt: saved?.at ?? null,
  }))
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

  const generate = useCallback(
    async (context: ChatContext) => {
      controller.current?.abort()
      const abort = new AbortController()
      controller.current = abort
      setState({ text: "", status: "streaming", error: null, generatedAt: null })

      try {
        const response = await fetch("/api/agent-prompt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chatId, context }),
          signal: abort.signal,
        })
        if (!response.ok || !response.body) {
          const body = (await response.json().catch(() => null)) as {
            error?: string
            code?: string
            resetAt?: string | null
          } | null
          if (body?.code === "DAILY_LIMIT_REACHED") onLimit(body.resetAt ?? null)
          setState((s) => ({
            ...s,
            status: "error",
            error: body?.error ?? "Couldn't generate the prompt. Try again.",
          }))
          return
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let text = ""
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          text += decoder.decode(value, { stream: true })
          setState((s) => ({ ...s, text }))
        }
        text += decoder.decode()
        if (!text.trim()) {
          setState((s) => ({
            ...s,
            status: "error",
            error: "The prompt came back empty. Try again.",
          }))
          return
        }
        setState({ text, status: "done", error: null, generatedAt: new Date().toISOString() })
        onGenerated()
      } catch (error) {
        if (abort.signal.aborted) return
        console.error(error)
        setState((s) => ({
          ...s,
          status: "error",
          error: "The connection dropped while generating. Try again.",
        }))
      }
    },
    [chatId, onGenerated, onLimit]
  )

  return { state, generate }
}

// -----------------------------------------------------------------------------
// Dialog
// -----------------------------------------------------------------------------

const timeFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
})

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-full border bg-background px-2 text-xs text-muted-foreground">
      {children}
    </span>
  )
}

export function AgentPromptDialog({
  open,
  onOpenChange,
  state,
  onRegenerate,
  canGenerate,
  context,
  stackCount,
  chatId,
  stackKey,
}: {
  chatId: string
  /** Changes when the Project Stack does (refreshes detected tooling). */
  stackKey: string
  open: boolean
  onOpenChange: (open: boolean) => void
  state: AgentPromptState
  onRegenerate: () => void
  /** False until the chat has at least one AI reply. */
  canGenerate: boolean
  context: ChatContext
  stackCount: number
}) {
  const [copied, setCopied] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const streaming = state.status === "streaming"

  // Follow the text while it streams in.
  useEffect(() => {
    const el = scrollRef.current
    if (el && streaming) el.scrollTop = el.scrollHeight
  }, [state.text, streaming])

  async function copy() {
    try {
      await navigator.clipboard.writeText(state.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([state.text], { type: "text/markdown" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "agent-setup-prompt.md"
    link.click()
    URL.revokeObjectURL(url)
  }

  const pm = packageManagerInfo(context.language, context.packageManager)

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-3xl"
      icon={
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-sky-400 ring-1 ring-white/10">
          <Terminal aria-hidden="true" className="size-5" />
        </span>
      }
      title="AI coding agent setup prompt"
      description="Paste it into Cursor, Claude Code, Windsurf or Bolt to scaffold and configure your whole project."
      footer={
        <>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={streaming || !canGenerate}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {state.text ? "Regenerate" : "Generate"}
          </button>
          <button
            type="button"
            onClick={download}
            disabled={!state.text || streaming}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download aria-hidden="true" className="size-4" />
            .md
          </button>
          <button
            type="button"
            onClick={copy}
            disabled={!state.text || streaming}
            className={cn(
              "inline-flex h-9 min-w-44 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-popover disabled:cursor-not-allowed",
              copied
                ? "bg-emerald-500 text-white"
                : "bg-sky-500 text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] hover:bg-sky-400 disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
            )}
          >
            {copied ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <Copy aria-hidden="true" className="size-4" />
            )}
            {copied ? "Copied!" : "Copy Agent Prompt"}
          </button>
          <span role="status" aria-live="polite" className="sr-only">
            {copied ? "Agent prompt copied to clipboard" : ""}
          </span>
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <Chip>{languageLabel(context.language) ?? "Any language"}</Chip>
        {pm && <Chip>{pm.label}</Chip>}
        <Chip>{budgetLabel(context.budget, true) ?? "Any budget"}</Chip>
        <Chip>
          {stackCount > 0 ? (
            <>
              <Layers aria-hidden="true" className="size-3 text-sky-500" />
              {stackCount} API{stackCount === 1 ? "" : "s"} from your stack
            </>
          ) : (
            <>
              <Sparkles aria-hidden="true" className="size-3 text-sky-500" />
              AI picks the best stack from this chat
            </>
          )}
        </Chip>
      </div>

      {open && <AgentToolingPanel chatId={chatId} stackKey={stackKey} />}

      {!canGenerate ? (
        <div className="rounded-xl border border-dashed px-4 py-10 text-center">
          <p className="text-sm font-medium">Nothing to build from yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Describe your project in the chat first. The prompt is generated from the conversation
            and your Project Stack.
          </p>
        </div>
      ) : (
        <>
          {state.status === "error" && state.error && (
            <p
              role="alert"
              className="mb-3 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm"
            >
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-destructive" />
              {state.error}
            </p>
          )}
          <div className="overflow-hidden rounded-xl bg-zinc-950 ring-1 ring-white/10">
            <div className="flex h-9 items-center justify-between border-b border-white/10 px-3.5">
              <span className="font-display text-[11px] tracking-wide text-zinc-400">
                agent-setup-prompt.md
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                {streaming ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-3 animate-spin text-sky-400" />
                    Writing your prompt…
                  </>
                ) : state.generatedAt ? (
                  <span suppressHydrationWarning>
                    Generated {timeFormat.format(new Date(state.generatedAt))}
                  </span>
                ) : null}
              </span>
            </div>
            <div
              ref={scrollRef}
              className="max-h-[50svh] min-h-48 overflow-y-auto px-4 py-3"
              aria-busy={streaming}
            >
              {state.text ? (
                <pre className="font-display text-[12.5px] leading-relaxed whitespace-pre-wrap text-zinc-100">
                  {state.text}
                  {streaming && (
                    <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse bg-sky-400" />
                  )}
                </pre>
              ) : streaming ? (
                <div className="space-y-2.5 py-1" aria-label="Generating">
                  {[92, 70, 84, 55, 76, 64].map((w, i) => (
                    <div
                      key={i}
                      className="h-3 animate-pulse rounded bg-white/10"
                      style={{ width: `${w}%`, animationDelay: `${i * 90}ms` }}
                    />
                  ))}
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-zinc-400">
                  Click Generate to create your setup prompt.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}
