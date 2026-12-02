"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type ReactNode,
} from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useChat } from "@ai-sdk/react"
import { toast } from "sonner"
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai"
import {
  AlertCircle,
  ArrowDown,
  Check,
  Clock,
  Code2,
  Crown,
  FolderKanban,
  Layers,
  Loader2,
  MessageSquare,
  RotateCcw,
  Share2,
  Sparkles,
  Terminal,
  X,
} from "lucide-react"

import {
  AgentPromptDialog,
  useAgentPrompt,
} from "@/components/ai/agent-prompt-dialog"
import { Composer } from "@/components/ai/composer"
import { ContextSelectors } from "@/components/ai/context-picker"
import { EmptyState } from "@/components/ai/empty-state"
import {
  ChatMessage,
  ThinkingIndicator,
  type MessageActions,
} from "@/components/ai/message"
import { ProjectStackDrawer } from "@/components/ai/project-stack-drawer"
import {
  SkillsBundleDialog,
  useSkillsBundle,
} from "@/components/ai/skills-bundle-dialog"
import type {
  AddToStack,
  RemoveFromStack,
} from "@/components/ai/recommendation-card"
import type { UpgradeReason } from "@/components/ai/upgrade-dialog"
import { ApiLogo } from "@/components/app/api-logo"
import { addToStack, removeFromStack } from "@/lib/ai/actions"
import { setProjectShared } from "@/lib/team/actions"
import {
  EMPTY_CONTEXT,
  languageLabel,
  sameContext,
  withPackageManager,
} from "@/lib/ai/context"
import {
  languagesMentioned,
  packageManagerMentioned,
} from "@/lib/ai/language-mentions"
import type { Language } from "@/lib/apis/constants"
import type { Usage } from "@/lib/ai/plan"
import type { ChatContext, ChatUIMessage } from "@/lib/ai/schemas"
import type { SeedApi, StackItem } from "@/lib/ai/types"
import type { PlanId } from "@/lib/pricing"
import { cn } from "@/lib/utils"

export type PlanInfo = {
  plan: PlanId
  modelLabel: string
  usage: Usage
  /** The user's team, if they have a seat (enables "Share with team"). */
  team: { name: string } | null
}

const PLAN_NAMES: Record<PlanId, string> = {
  explorer: "Free",
  pro: "Pro",
  team: "Team",
}

type ParsedError = {
  message: string
  code: string | null
  resetAt: string | null
}

/** Errors from /api/chat arrive as the response body: `{ error, code? }`. */
function parseError(error: Error | undefined): ParsedError | null {
  if (!error) return null
  try {
    const body = JSON.parse(error.message) as {
      error?: string
      code?: string
      resetAt?: string | null
    }
    if (body.error) {
      return {
        message: body.error,
        code: body.code ?? null,
        resetAt: body.resetAt ?? null,
      }
    }
  } catch {
    // Not JSON: a stream error already mapped to friendly text on the server.
  }
  return {
    message: error.message || "Something went wrong. Try again.",
    code: null,
    resetAt: null,
  }
}

/**
 * Auto-continue only after the user answered the AI's context question.
 * (The generic helper would also fire after server-run tools and loop.)
 */
function answeredContextQuestion({ messages }: { messages: ChatUIMessage[] }) {
  const last = messages.at(-1)
  if (!last || last.role !== "assistant") return false
  const stepStart = last.parts.findLastIndex((p) => p.type === "step-start")
  const answered = last.parts
    .slice(stepStart + 1)
    .some(
      (p) =>
        p.type === "tool-requestProjectContext" &&
        p.state === "output-available"
    )
  return answered && lastAssistantMessageIsCompleteWithToolCalls({ messages })
}

function hasVisibleOutput(message: ChatUIMessage | undefined) {
  return !!message?.parts.some(
    (p) => (p.type === "text" && p.text.trim()) || p.type.startsWith("tool-")
  )
}

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
})

const noSubscribe = () => () => {}

/**
 * True once hydrated. Times are formatted in the browser's locale and
 * timezone, which the server can't know, so they only render client-side.
 */
function useIsClient() {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false
  )
}

/** "7 / 10 daily messages left" for free-plan users. */
function DailyCounter({
  remaining,
  limit,
  resetAt,
}: {
  remaining: number
  limit: number
  resetAt: string | null
}) {
  const low = remaining <= 3
  const isClient = useIsClient()
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs tabular-nums",
        remaining === 0
          ? "text-destructive"
          : low
            ? "text-amber-600 dark:text-amber-400"
            : "text-muted-foreground"
      )}
      title={
        resetAt && isClient
          ? `Free messages come back 24 hours after use. Next one: ${timeFormat.format(new Date(resetAt))}`
          : "Free messages come back 24 hours after use."
      }
    >
      <MessageSquare aria-hidden="true" className="size-3.5" />
      <span>
        <span className="font-semibold">{remaining}</span> / {limit} daily
        messages left
      </span>
    </span>
  )
}

function listLabels(languages: Language[]) {
  const labels = languages.map((l) => languageLabel(l) ?? l)
  return labels.length <= 2
    ? labels.join(" and ")
    : `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`
}

/**
 * Asked before sending when a message names a different language than the
 * project's ("You mentioned Python, but this project uses JS / TS") or names
 * several. The message waits in the composer until an option is picked.
 */
function LanguageQuestion({
  question,
  onAnswer,
  onDismiss,
}: {
  question: { options: Language[]; current: Language | null }
  /** A language to use, or null to send with the current context. */
  onAnswer: (language: Language | null) => void
  onDismiss: () => void
}) {
  const { options, current } = question
  const currentLabel = languageLabel(current)
  const conflict = options.length === 1 && current !== null

  return (
    <div
      role="group"
      aria-labelledby="language-question"
      className="mb-2 rounded-2xl border border-sky-500/30 bg-sky-500/5 p-3.5 text-left motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 sm:p-4"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
          <Code2 aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p id="language-question" className="text-sm font-medium">
            {conflict
              ? `You mentioned ${languageLabel(options[0])}, but this project uses ${currentLabel}. Which should I use?`
              : `Your message mentions ${listLabels(options)}. Which language should I use?`}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Install commands and code samples follow this choice. You can change
            it anytime in the toolbar below.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {options.map((language, i) => (
              <button
                key={language}
                type="button"
                onClick={() => onAnswer(language)}
                className={cn(
                  "inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  i === 0
                    ? "bg-sky-500 text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] hover:bg-sky-400"
                    : "border bg-background hover:bg-muted"
                )}
              >
                Use {languageLabel(language)}
              </button>
            ))}
            {current && !options.includes(current) && (
              <button
                type="button"
                onClick={() => onAnswer(null)}
                className="inline-flex h-8 items-center rounded-lg border bg-background px-3 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                Keep {currentLabel}
              </button>
            )}
            {!current && (
              <button
                type="button"
                onClick={() => onAnswer(null)}
                className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                Send as written
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss and keep editing"
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  )
}

export function ChatView({
  chatId,
  persisted,
  initialMessages,
  initialStack,
  initialShared,
  initialContext,
  initialAgentPrompt,
  initialPrompt,
  seedApi,
  planInfo,
  projectCount,
  headerStart,
  onPersisted,
  onTurnFinished,
  onUpgrade,
  onManageProjects,
}: {
  chatId: string
  /** Whether the chat already exists in the database. */
  persisted: boolean
  initialMessages: ChatUIMessage[]
  initialStack: StackItem[]
  /** The stack is shared with the user's team. */
  initialShared: boolean
  initialContext: ChatContext
  initialAgentPrompt: { text: string; at: string | null } | null
  /** Text to pre-fill in the message box (not sent until the user does). */
  initialPrompt?: string
  seedApi: SeedApi | null
  planInfo: PlanInfo
  /** Saved project chats right now (optimistic, from the sidebar). */
  projectCount: number
  /** Sidebar toggles, rendered at the start of the header. */
  headerStart?: ReactNode
  /** The first message was accepted: the chat now exists. */
  onPersisted: (chatId: string, firstMessage: string) => void
  /** A turn finished (or usage changed): refresh server data. */
  onTurnFinished: () => void
  onUpgrade: (reason: UpgradeReason, resetAt?: string | null) => void
  onManageProjects: () => void
}) {
  const [context, setContext] = useState<ChatContext>(initialContext)

  const [stack, setStack] = useState<StackItem[]>(initialStack)
  const [stackOpen, setStackOpen] = useState(false)
  const [sharedWithTeam, setSharedWithTeam] = useState(initialShared)
  const [sharePending, startShare] = useTransition()
  const router = useRouter()

  function toggleTeamShare() {
    updateTeamShare(!sharedWithTeam)
  }

  function updateTeamShare(next: boolean) {
    if (!planInfo.team) return
    const teamName = planInfo.team.name
    setSharedWithTeam(next)
    startShare(async () => {
      const result = await setProjectShared(chatId, next)
      if (!result.ok) {
        setSharedWithTeam(!next)
        toast.error(result.error)
        return
      }
      if (next) {
        toast.success(`Shared with ${teamName}.`, {
          description: "Teammates can now edit the stack and leave feedback.",
          action: { label: "Open Team", onClick: () => router.push("/team") },
        })
      } else {
        toast.success("No longer shared with your team.")
      }
    })
  }

  // "Share with your team?" the first time a project's stack gets an API
  // (0 → 1), once per project. Remembered per browser, so removing and
  // re-adding APIs doesn't ask again.
  const prevStackCount = useRef(initialStack.length)
  const updateTeamShareRef = useRef(updateTeamShare)
  useEffect(() => {
    updateTeamShareRef.current = updateTeamShare
  })
  const team = planInfo.team
  useEffect(() => {
    const before = prevStackCount.current
    prevStackCount.current = stack.length
    if (before !== 0 || stack.length !== 1 || !team || sharedWithTeam) return
    const key = `apifinder:share-asked:${chatId}`
    try {
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, "1")
    } catch {
      // Storage blocked: ask anyway (at worst, once per page load).
    }
    toast(`Share this project with ${team.name}?`, {
      description:
        "Teammates see its stack on the Team page and can add APIs and leave feedback.",
      duration: 12000,
      action: {
        label: "Share",
        onClick: () => updateTeamShareRef.current(true),
      },
      cancel: { label: "Not now", onClick: () => {} },
    })
  }, [stack.length, team, sharedWithTeam, chatId])
  const [agentOpen, setAgentOpen] = useState(false)
  const [skillsOpen, setSkillsOpen] = useState(false)
  /** Set when the server reports the daily limit (counter may be stale). */
  const [limitHit, setLimitHit] = useState<{ resetAt: string | null } | null>(
    null
  )
  const persistedRef = useRef(persisted)
  const firstMessageRef = useRef<string | null>(null)

  const { usage } = planInfo
  const limited = usage.free

  const seedSlug = seedApi?.slug ?? null
  // Only the newest message is sent; the server loads the history. The
  // selected context rides along in each call's `body` option.
  const transport = useMemo(
    () =>
      new DefaultChatTransport<ChatUIMessage>({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ id, messages, body }) => ({
          body: {
            context: EMPTY_CONTEXT,
            ...body,
            id,
            message: messages.at(-1),
            seedApiSlug: seedSlug,
          },
        }),
      }),
    [seedSlug]
  )

  const {
    messages,
    sendMessage,
    regenerate,
    stop,
    status,
    error,
    clearError,
    addToolOutput,
  } = useChat<ChatUIMessage>({
    id: chatId,
    messages: initialMessages,
    transport,
    sendAutomaticallyWhen: answeredContextQuestion,
    onFinish: () => onTurnFinished(),
    onError: (err) => {
      const parsed = parseError(err)
      if (parsed?.code === "DAILY_LIMIT_REACHED") {
        setLimitHit({ resetAt: parsed.resetAt })
        onUpgrade("messages", parsed.resetAt)
      } else if (parsed?.code === "PROJECT_LIMIT_REACHED") {
        onUpgrade("projects")
      }
    },
  })

  // The server accepted the message once the response starts streaming: the
  // chat exists now, and the daily counter changed.
  useEffect(() => {
    if (status !== "streaming") return
    if (!persistedRef.current) {
      persistedRef.current = true
      onPersisted(chatId, firstMessageRef.current ?? "")
    }
    if (limited) onTurnFinished()
  }, [status, chatId, onPersisted, onTurnFinished, limited])

  const busy = status === "submitted" || status === "streaming"
  const parsedError = parseError(error)
  const empty = messages.length === 0

  const dailyRemaining = limitHit ? 0 : usage.daily.remaining
  const dailyExhausted = limited && dailyRemaining === 0
  const dailyResetAt = limitHit?.resetAt ?? usage.daily.resetAt
  const projectBlocked =
    !persisted &&
    empty &&
    usage.projects.limit !== null &&
    projectCount >= usage.projects.limit

  // ---------------------------------------------------------------------------
  // Sending, with a language check: a message that names a different
  // language than the project's (or several) asks which one first.
  // ---------------------------------------------------------------------------
  const [languageQuestion, setLanguageQuestion] = useState<{
    text: string
    options: Language[]
    current: Language | null
  } | null>(null)
  /** Bumped to remount (clear) the composer after a held message is sent. */
  const [composerKey, setComposerKey] = useState(0)

  function dispatch(text: string, nextContext: ChatContext) {
    clearError()
    if (messages.length === 0) firstMessageRef.current = text
    void sendMessage({ text }, { body: { context: nextContext } })
  }

  /** The context with `language` (and a package manager named in `text`). */
  function contextFor(language: Language, text: string): ChatContext {
    const named = packageManagerMentioned(text, language)
    return withPackageManager({
      ...context,
      language,
      packageManager:
        named ??
        (language === context.language ? context.packageManager : null),
    })
  }

  /** Returns false when the message is held for the language question. */
  function send(text: string): boolean | void {
    if (busy || dailyExhausted || projectBlocked) return false
    const mentioned = languagesMentioned(text)
    const current = context.language
    const conflict =
      mentioned.length === 1 && current !== null && mentioned[0] !== current
    if (mentioned.length >= 2 || conflict) {
      setLanguageQuestion({ text, options: mentioned, current })
      return false
    }
    // One language named and none chosen yet (or the same one, maybe with a
    // package manager): fill the selectors in instead of asking.
    let next = context
    if (mentioned.length === 1) {
      next = contextFor(mentioned[0], text)
      if (!sameContext(next, context)) setContext(next)
    }
    setLanguageQuestion(null)
    dispatch(text, next)
  }

  /** Answer the language question: a language, or null to keep the context. */
  function answerLanguage(language: Language | null) {
    if (!languageQuestion) return
    const { text } = languageQuestion
    const next = language ? contextFor(language, text) : context
    if (!sameContext(next, context)) setContext(next)
    setLanguageQuestion(null)
    setComposerKey((key) => key + 1)
    dispatch(text, next)
  }

  // ---------------------------------------------------------------------------
  // Scrolling: follow the stream unless the user scrolled up.
  // ---------------------------------------------------------------------------
  const scrollRef = useRef<HTMLDivElement>(null)
  const [atBottom, setAtBottom] = useState(true)
  // The jump-to-latest arrow shows only while the user scrolls *down* (on
  // the way to the latest message); scrolling up to read hides it so it
  // doesn't sit on top of the content.
  const [showJump, setShowJump] = useState(false)
  const lastScrollTop = useRef(0)
  /** True during the smooth scroll started by the arrow itself. */
  const jumping = useRef(false)

  useEffect(() => {
    const el = scrollRef.current
    // Follow new messages. An empty chat (welcome + templates) stays at the
    // top: on phones it's taller than the screen, and jumping to its end
    // would hide the heading and composer.
    if (el && atBottom && messages.length > 0) el.scrollTop = el.scrollHeight
  }, [messages, status, atBottom])

  function onScroll() {
    const el = scrollRef.current
    if (!el) return
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    const delta = el.scrollTop - lastScrollTop.current
    lastScrollTop.current = el.scrollTop
    setAtBottom(nearBottom)

    if (nearBottom) {
      jumping.current = false
      setShowJump(false)
    } else if (jumping.current && delta >= 0) {
      return
    } else if (delta > 2) {
      setShowJump(true)
    } else if (delta < -2) {
      // Scrolling up also cancels an in-progress jump.
      jumping.current = false
      setShowJump(false)
    }
  }

  function scrollToBottom() {
    const el = scrollRef.current
    if (!el) return
    jumping.current = true
    setShowJump(false)
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
  }

  // ---------------------------------------------------------------------------
  // Agent setup prompt
  // ---------------------------------------------------------------------------
  const onAgentLimit = useCallback(
    (resetAt: string | null) => {
      setLimitHit({ resetAt })
      setAgentOpen(false)
      onUpgrade("messages", resetAt)
    },
    [onUpgrade]
  )
  const agent = useAgentPrompt({
    chatId,
    saved: initialAgentPrompt,
    onLimit: onAgentLimit,
    onGenerated: onTurnFinished,
  })
  const canGenerateAgent = messages.some((m) => m.role === "assistant")

  function openAgentPrompt() {
    setStackOpen(false)
    setAgentOpen(true)
    const idle = agent.state.status === "idle" || agent.state.status === "error"
    if (canGenerateAgent && idle && !agent.state.text) {
      if (dailyExhausted) {
        setAgentOpen(false)
        onUpgrade("messages", dailyResetAt)
        return
      }
      void agent.generate(context)
    }
  }

  // ---------------------------------------------------------------------------
  // Agent Skills bundle (.zip)
  // ---------------------------------------------------------------------------
  const onSkillsLimit = useCallback(
    (resetAt: string | null) => {
      setLimitHit({ resetAt })
      setSkillsOpen(false)
      onUpgrade("messages", resetAt)
    },
    [onUpgrade]
  )
  const skills = useSkillsBundle({
    chatId,
    onLimit: onSkillsLimit,
    onGenerated: onTurnFinished,
  })
  const stackKey = stack.map((item) => item.id).join(",")
  const skillsSignature = `${stackKey}|${context.language}|${context.packageManager}|${context.budget}`

  function openSkillsBundle() {
    setStackOpen(false)
    setSkillsOpen(true)
  }

  async function generateSkills() {
    if (dailyExhausted) {
      setSkillsOpen(false)
      onUpgrade("messages", dailyResetAt)
      return null
    }
    return skills.generate(context, skillsSignature)
  }

  function regenerateAgentPrompt() {
    if (dailyExhausted) {
      setAgentOpen(false)
      onUpgrade("messages", dailyResetAt)
      return
    }
    void agent.generate(context)
  }

  // ---------------------------------------------------------------------------
  // Message actions
  // ---------------------------------------------------------------------------
  const onAdd: AddToStack = useCallback(
    async (option, submitToCatalog) => {
      const result = await addToStack({
        sessionId: chatId,
        option,
        submitToCatalog,
      })
      if (!result.ok) return { ok: false, error: result.error }
      setStack((items) =>
        items.some((i) => i.id === result.data.id)
          ? items
          : [...items, result.data]
      )
      return { ok: true }
    },
    [chatId]
  )

  const onRemove = useCallback(async (id: string) => {
    const result = await removeFromStack(id)
    if (result.ok) setStack((items) => items.filter((i) => i.id !== id))
  }, [])

  const isInStack = useCallback(
    (name: string) =>
      stack.some((i) => i.name.toLowerCase() === name.toLowerCase()),
    [stack]
  )

  /** Remove from a recommendation card, which only knows the API's name. */
  const onRemoveByName: RemoveFromStack = useCallback(
    async (name) => {
      const item = stack.find(
        (i) => i.name.toLowerCase() === name.toLowerCase()
      )
      if (!item) return { ok: true }
      const result = await removeFromStack(item.id)
      if (!result.ok) return { ok: false, error: result.error }
      setStack((items) => items.filter((i) => i.id !== item.id))
      return { ok: true }
    },
    [stack]
  )

  const last = messages.at(-1)
  const pendingQuestion =
    !busy && last?.role === "assistant"
      ? last.parts.findLast(
          (part) =>
            part.type === "tool-requestProjectContext" &&
            part.state === "input-available"
        )
      : undefined
  const answerableToolCallId =
    pendingQuestion && "toolCallId" in pendingQuestion
      ? pendingQuestion.toolCallId
      : null

  const onAnswerContext = useCallback(
    (toolCallId: string, answer: ChatContext) => {
      setContext(answer)
      void addToolOutput({
        tool: "requestProjectContext",
        toolCallId,
        output: answer,
        // Used by the automatic follow-up request.
        options: { body: { context: answer } },
      })
    },
    [addToolOutput]
  )

  const actions: MessageActions = {
    context,
    onContextChange: setContext,
    answerableToolCallId,
    onAnswerContext,
    isInStack,
    onAdd,
    onRemove: onRemoveByName,
  }

  const showThinking =
    status === "submitted" ||
    (status === "streaming" &&
      last?.role === "assistant" &&
      !hasVisibleOutput(last))

  // ---------------------------------------------------------------------------
  // Composer area
  // ---------------------------------------------------------------------------
  const isLimitError =
    parsedError?.code === "DAILY_LIMIT_REACHED" ||
    parsedError?.code === "PROJECT_LIMIT_REACHED"

  const errorBanner = parsedError && !isLimitError && (
    <div
      role="alert"
      className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-left text-sm"
    >
      <AlertCircle
        aria-hidden="true"
        className="size-4 shrink-0 text-destructive"
      />
      <span className="min-w-0 flex-1 text-foreground">
        {parsedError.message}
      </span>
      <button
        type="button"
        onClick={() => {
          clearError()
          void regenerate({ body: { context } })
        }}
        className="inline-flex h-7 items-center gap-1.5 rounded-md border bg-background px-2.5 text-xs font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <RotateCcw aria-hidden="true" className="size-3.5" />
        Retry
      </button>
    </div>
  )

  const upgradeButton = (reason: UpgradeReason) => (
    <button
      type="button"
      onClick={() => onUpgrade(reason, dailyResetAt)}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-sky-500 px-3 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500"
    >
      <Crown aria-hidden="true" className="size-4" />
      Upgrade to Pro
    </button>
  )

  const limitBanner = projectBlocked ? (
    <div className="mb-2 flex flex-wrap items-center gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/5 px-4 py-3 text-left text-sm">
      <FolderKanban
        aria-hidden="true"
        className="size-4 shrink-0 text-sky-500"
      />
      <span className="min-w-0 flex-1">
        <span className="font-medium">
          You&apos;ve used all {usage.projects.limit} free projects.
        </span>{" "}
        <span className="text-muted-foreground">
          Delete an old project chat to start a new one, or upgrade for
          unlimited projects.
        </span>
      </span>
      <button
        type="button"
        onClick={onManageProjects}
        className="inline-flex h-8 items-center rounded-lg border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        Manage projects
      </button>
      {upgradeButton("projects")}
    </div>
  ) : dailyExhausted ? (
    <div
      role="status"
      className="mb-2 flex flex-wrap items-center gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/5 px-4 py-3 text-left text-sm"
    >
      <Clock aria-hidden="true" className="size-4 shrink-0 text-sky-500" />
      <span className="min-w-0 flex-1">
        <span className="font-medium">
          You&apos;ve used today&apos;s {usage.daily.limit} free messages.
        </span>{" "}
        <span className="text-muted-foreground">
          {dailyResetAt ? (
            <>
              Your next one is back at{" "}
              <span suppressHydrationWarning>
                {timeFormat.format(new Date(dailyResetAt))}
              </span>
              .
            </>
          ) : (
            "They come back 24 hours after use."
          )}
        </span>
      </span>
      {upgradeButton("messages")}
    </div>
  ) : null

  const languageQuestionCard = languageQuestion && (
    <LanguageQuestion
      question={languageQuestion}
      onAnswer={answerLanguage}
      onDismiss={() => setLanguageQuestion(null)}
    />
  )

  const composerBlock = (
    <>
      {errorBanner}
      {limitBanner}
      {languageQuestionCard}
      <Composer
        key={composerKey}
        onSend={send}
        onStop={() => void stop()}
        busy={busy}
        disabled={dailyExhausted || projectBlocked}
        autoFocus={empty && !projectBlocked}
        initialText={empty ? initialPrompt : undefined}
        placeholder={
          dailyExhausted
            ? "Daily free messages used. Upgrade to keep going."
            : projectBlocked
              ? "Free project limit reached."
              : empty
                ? seedApi
                  ? `Ask anything about ${seedApi.name}…`
                  : "e.g. A fitness app with workout tracking, payments and push notifications"
                : answerableToolCallId
                  ? "Or type your answer…"
                  : "Ask a follow-up…"
        }
        toolbar={
          <ContextSelectors
            value={context}
            onChange={setContext}
            disabled={busy}
          />
        }
      />
      {empty && limited && dailyRemaining !== null && (
        <div className="mt-2 flex justify-center">
          <DailyCounter
            remaining={dailyRemaining}
            limit={usage.daily.limit}
            resetAt={dailyResetAt}
          />
        </div>
      )}
    </>
  )

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* Header */}
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-2 sm:px-3">
        {headerStart}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {seedApi ? (
            <Link
              href={`/api/${seedApi.slug}`}
              className="flex min-w-0 items-center gap-2 rounded-md px-1 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <ApiLogo
                name={seedApi.name}
                logoUrl={seedApi.logoUrl}
                className="size-6"
              />
              <span className="truncate font-display text-sm font-semibold">
                {seedApi.name}
              </span>
            </Link>
          ) : (
            <span className="flex items-center gap-1.5 truncate font-display text-sm font-semibold">
              <Sparkles
                aria-hidden="true"
                className="size-4 shrink-0 text-sky-500"
              />
              AI Workspace
            </span>
          )}
        </div>

        <span
          className="hidden h-6 items-center gap-1 rounded-full bg-muted px-2.5 text-[11px] font-medium text-muted-foreground sm:inline-flex"
          title={`Answers by Claude ${planInfo.modelLabel}`}
        >
          {planInfo.modelLabel} · {PLAN_NAMES[planInfo.plan]}
        </span>

        {/* Team members: share this project's stack in one click. */}
        {planInfo.team && !empty && (
          <button
            type="button"
            onClick={toggleTeamShare}
            disabled={sharePending}
            aria-pressed={sharedWithTeam}
            title={
              sharedWithTeam
                ? `Shared with ${planInfo.team.name}. Click to stop sharing.`
                : `Share this project's stack with ${planInfo.team.name}`
            }
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-60",
              sharedWithTeam
                ? "border-sky-500/40 bg-sky-500/10 text-sky-700 hover:bg-sky-500/15 dark:text-sky-300"
                : "bg-background hover:bg-muted"
            )}
          >
            {sharePending ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : sharedWithTeam ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <Share2 aria-hidden="true" className="size-4 text-sky-500" />
            )}
            <span className="hidden sm:inline">
              {sharedWithTeam ? "Shared" : "Share"}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setStackOpen(true)}
          className="relative inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <Layers aria-hidden="true" className="size-4 text-sky-500" />
          <span className="hidden sm:inline">Project Stack</span>
          <span
            key={stack.length}
            className={cn(
              "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold",
              stack.length
                ? "bg-sky-500 text-zinc-950 motion-safe:animate-in motion-safe:zoom-in-75"
                : "bg-muted text-muted-foreground"
            )}
          >
            {stack.length}
            <span className="sr-only"> APIs in your stack</span>
          </span>
        </button>
      </header>

      {/* Messages */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="h-full overflow-y-auto overscroll-contain"
        >
          {empty ? (
            <EmptyState
              seedApi={seedApi}
              language={context.language}
              onPick={send}
              composer={composerBlock}
            />
          ) : (
            <div
              className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6"
              aria-live="polite"
              aria-busy={busy}
            >
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  actions={actions}
                />
              ))}
              {showThinking && <ThinkingIndicator />}
            </div>
          )}
        </div>

        {/* Always mounted so it can animate out as well as in. */}
        {!empty && (
          <button
            type="button"
            onClick={scrollToBottom}
            aria-label="Scroll to latest message"
            aria-hidden={!(showJump && !atBottom)}
            tabIndex={showJump && !atBottom ? 0 : -1}
            className={cn(
              "group/jump absolute bottom-4 left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full border bg-background/85 text-muted-foreground shadow-lg shadow-black/10 backdrop-blur-md outline-none hover:border-sky-500/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 active:scale-90",
              "transition-[opacity,translate,scale,color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity",
              showJump && !atBottom
                ? "translate-y-0 scale-100 opacity-100"
                : "pointer-events-none translate-y-3 scale-90 opacity-0"
            )}
          >
            <ArrowDown
              aria-hidden="true"
              className="size-4 transition-transform duration-200 group-hover/jump:translate-y-0.5"
            />
          </button>
        )}
      </div>

      {/* Composer (centred in the welcome screen until the chat starts) */}
      {!empty && (
        <div className="shrink-0 px-3 pb-3 sm:px-6 sm:pb-4">
          <div className="mx-auto w-full max-w-4xl">
            {/* Quick actions */}
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openAgentPrompt}
                className="group inline-flex h-8 items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/5 px-3 text-xs font-semibold text-sky-700 transition-colors outline-none hover:border-sky-500/60 hover:bg-sky-500/10 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300"
              >
                <Terminal aria-hidden="true" className="size-3.5" />
                Generate Agent Prompt
                {agent.state.status === "streaming" && (
                  <span className="size-1.5 animate-pulse rounded-full bg-sky-500" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setStackOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <Layers aria-hidden="true" className="size-3.5" />
                Stack · {stack.length}
              </button>
              {limited && dailyRemaining !== null && (
                <span className="ml-auto">
                  <DailyCounter
                    remaining={dailyRemaining}
                    limit={usage.daily.limit}
                    resetAt={dailyResetAt}
                  />
                </span>
              )}
            </div>
            {composerBlock}
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              AI recommendations can be wrong. Check pricing and docs before you
              commit.
            </p>
          </div>
        </div>
      )}

      <ProjectStackDrawer
        open={stackOpen}
        onOpenChange={setStackOpen}
        items={stack}
        onRemove={onRemove}
        team={
          planInfo.team
            ? {
                name: planInfo.team.name,
                chatId,
                shared: sharedWithTeam,
                onSharedChange: setSharedWithTeam,
              }
            : null
        }
        onGenerateAgentPrompt={openAgentPrompt}
        onDownloadSkills={openSkillsBundle}
      />
      <AgentPromptDialog
        open={agentOpen}
        onOpenChange={setAgentOpen}
        state={agent.state}
        onRegenerate={regenerateAgentPrompt}
        canGenerate={canGenerateAgent}
        context={context}
        stackCount={stack.length}
        chatId={chatId}
        stackKey={stackKey}
      />
      <SkillsBundleDialog
        open={skillsOpen}
        onOpenChange={setSkillsOpen}
        state={skills.state}
        onGenerate={generateSkills}
        canGenerate={canGenerateAgent}
        context={context}
        stackNames={stack.map((item) => item.name)}
        signature={skillsSignature}
      />
    </div>
  )
}
