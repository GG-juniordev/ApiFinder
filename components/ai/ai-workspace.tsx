"use client"

import { useCallback, useMemo, useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { PanelLeft } from "lucide-react"
import { toast } from "sonner"

import {
  ChatSidebar,
  SidebarRail,
  type SidebarAccount,
  type SidebarActions,
} from "@/components/ai/chat-sidebar"
import { ChatView, type PlanInfo } from "@/components/ai/chat-view"
import {
  UpgradeDialog,
  type UpgradeReason,
} from "@/components/ai/upgrade-dialog"
import { useAppChrome } from "@/components/app/app-chrome"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import type { CurrentUser } from "@/lib/auth/dal"
import { deleteChat, renameChat, setChatPinned } from "@/lib/ai/actions"
import { withPackageManager } from "@/lib/ai/context"
import type { ChatContext, ChatUIMessage } from "@/lib/ai/schemas"
import type {
  ChatSession,
  ChatSessionSummary,
  SeedApi,
  StackItem,
} from "@/lib/ai/types"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

// -----------------------------------------------------------------------------
// Desktop sidebar collapsed preference (per browser; storage may be blocked)
// -----------------------------------------------------------------------------
const COLLAPSE_KEY = "ai-sidebar-collapsed"
const collapseListeners = new Set<() => void>()

function readCollapsed() {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1"
  } catch {
    return false
  }
}

function writeCollapsed(value: boolean) {
  try {
    window.localStorage.setItem(COLLAPSE_KEY, value ? "1" : "0")
  } catch {
    // Not persisted; the in-memory toggle still works for this visit.
  }
  memoryCollapsed = value
  collapseListeners.forEach((listener) => listener())
}

let memoryCollapsed: boolean | null = null

function useSidebarCollapsed() {
  return useSyncExternalStore(
    (listener) => {
      collapseListeners.add(listener)
      return () => collapseListeners.delete(listener)
    },
    () => memoryCollapsed ?? readCollapsed(),
    () => false
  )
}

// -----------------------------------------------------------------------------

export type ActiveChat = {
  session: ChatSession
  messages: ChatUIMessage[]
  stack: StackItem[]
  /** Its stack is shared with the user's team (see /team). */
  sharedWithTeam: boolean
}

/**
 * /ai client root: project-chat sidebar (collapsible on desktop, a drawer on
 * mobile) and the active chat. Sidebar edits are applied optimistically on
 * top of the server-provided list.
 */
export function AiWorkspace({
  user,
  sessions: serverSessions,
  activeChat,
  seedApi,
  initialPrompt,
  initialContext,
  planInfo,
}: {
  user: CurrentUser
  sessions: ChatSessionSummary[]
  activeChat: ActiveChat | null
  seedApi: SeedApi | null
  /** Pre-filled message (?prompt=) for the draft chat opened with the page. */
  initialPrompt: string | null
  initialContext: ChatContext
  planInfo: PlanInfo
}) {
  const router = useRouter()
  const { openSearch } = useAppChrome()
  const collapsed = useSidebarCollapsed()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [draftId, setDraftId] = useState(() => crypto.randomUUID())
  // The pre-filled prompt belongs to the first draft only: a "New chat"
  // started afterwards opens empty.
  const [promptDraftId] = useState(draftId)

  // Optimistic overlay on the server list.
  const [created, setCreated] = useState<ChatSessionSummary | null>(null)
  const [removed, setRemoved] = useState<Set<string>>(() => new Set())
  const [overrides, setOverrides] = useState<
    Record<string, Partial<Pick<ChatSessionSummary, "title" | "pinned">>>
  >({})

  const sessions = useMemo(() => {
    const list = serverSessions
      .filter((s) => !removed.has(s.id))
      .map((s) => ({ ...s, ...overrides[s.id] }))
    if (
      created &&
      !removed.has(created.id) &&
      !list.some((s) => s.id === created.id)
    ) {
      list.unshift({ ...created, ...overrides[created.id] })
    }
    return list.sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        b.updatedAt.localeCompare(a.updatedAt)
    )
  }, [serverSessions, removed, overrides, created])

  const chatId = activeChat?.session.id ?? draftId
  const activeId =
    activeChat?.session.id ?? (created?.id === draftId ? draftId : null)

  const [upgrade, setUpgrade] = useState<{
    reason: UpgradeReason
    resetAt: string | null
  } | null>(null)
  const openUpgrade = useCallback(
    (reason: UpgradeReason, resetAt: string | null = null) =>
      setUpgrade({ reason, resetAt }),
    []
  )

  const projectLimit = planInfo.usage.projects.limit
  const projectsFull = projectLimit !== null && sessions.length >= projectLimit

  const newChat = useCallback(() => {
    // Free plan at 5/5: explain the limit instead of opening a dead-end draft.
    if (projectsFull) {
      setMobileOpen(false)
      openUpgrade("projects")
      return
    }
    setDraftId(crypto.randomUUID())
    setMobileOpen(false)
    router.push("/ai")
  }, [router, projectsFull, openUpgrade])

  /** Reveal the project list so the user can delete a chat. */
  const manageProjects = useCallback(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) writeCollapsed(false)
    else setMobileOpen(true)
  }, [])

  const setOverride = useCallback(
    (
      id: string,
      patch: Partial<Pick<ChatSessionSummary, "title" | "pinned">>
    ) => setOverrides((all) => ({ ...all, [id]: { ...all[id], ...patch } })),
    []
  )

  const actions: SidebarActions = useMemo(
    () => ({
      onNewChat: newChat,
      onNavigate: () => setMobileOpen(false),
      onSearchApis: () => {
        setMobileOpen(false)
        openSearch()
      },
      onRename: async (id, title) => {
        const previous = sessions.find((s) => s.id === id)?.title
        setOverride(id, { title })
        const result = await renameChat(id, title)
        if (!result.ok) {
          if (previous) setOverride(id, { title: previous })
          toast.error(result.error || "Couldn't rename this chat. Try again.")
        }
      },
      onTogglePin: async (id, pinned) => {
        setOverride(id, { pinned })
        const result = await setChatPinned(id, pinned)
        if (!result.ok) {
          setOverride(id, { pinned: !pinned })
          toast.error(result.error || "Couldn't update this chat. Try again.")
        }
      },
      onDelete: async (id) => {
        setRemoved((set) => new Set(set).add(id))
        const result = await deleteChat(id)
        if (!result.ok) {
          setRemoved((set) => {
            const next = new Set(set)
            next.delete(id)
            return next
          })
          toast.error(result.error || "Couldn't delete this chat. Try again.")
          return
        }
        if (id === chatId) newChat()
      },
    }),
    [newChat, sessions, setOverride, chatId, openSearch]
  )

  const onPersisted = useCallback(
    (id: string, firstMessage: string) => {
      const now = new Date().toISOString()
      const text = firstMessage.replace(/\s+/g, " ").trim()
      setCreated({
        id,
        title:
          text.length > 60
            ? `${text.slice(0, 57).trimEnd()}…`
            : text || "New project chat",
        pinned: false,
        seedApiSlug: seedApi?.slug ?? null,
        seedApi: seedApi
          ? { name: seedApi.name, logoUrl: seedApi.logoUrl }
          : null,
        createdAt: now,
        updatedAt: now,
      })
      // Give the chat its own URL without a navigation (keeps the stream).
      window.history.replaceState(null, "", `/ai?chat=${id}`)
    },
    [seedApi]
  )

  // Pick up the AI-generated title, new ordering and quota.
  const onTurnFinished = useCallback(() => router.refresh(), [router])

  // The AI page has no top navbar: the sidebar carries the app navigation.
  const account: SidebarAccount = {
    user,
    plan: planInfo.plan,
    projectLimit,
    projectCount: sessions.length,
  }

  // Mobile only: desktop always shows the panel or the rail.
  const headerStart = (
    <button
      type="button"
      onClick={() => setMobileOpen(true)}
      aria-label="Open project chats"
      className="flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 lg:hidden"
    >
      <PanelLeft aria-hidden="true" className="size-4" />
    </button>
  )

  const context: ChatContext = withPackageManager(
    activeChat
      ? {
          language: activeChat.session.language,
          budget: activeChat.session.budget,
          packageManager: activeChat.session.packageManager,
        }
      : initialContext
  )
  const savedAgentPrompt = activeChat?.session.agentPrompt
    ? {
        text: activeChat.session.agentPrompt,
        at: activeChat.session.agentPromptAt,
      }
    : null

  return (
    <div className="flex h-svh overflow-hidden">
      <aside
        aria-label="Project chats"
        className={cn(
          "hidden shrink-0 border-r bg-sidebar lg:block",
          collapsed ? "w-14" : "w-72"
        )}
      >
        {collapsed ? (
          <SidebarRail
            actions={actions}
            account={account}
            onExpand={() => writeCollapsed(false)}
          />
        ) : (
          <ChatSidebar
            sessions={sessions}
            activeId={activeId}
            actions={actions}
            account={account}
            onCollapse={() => writeCollapsed(true)}
          />
        )}
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className={cn(
            marketingFonts,
            "w-[85%] gap-0 bg-sidebar p-0 font-text sm:max-w-xs"
          )}
        >
          <SheetTitle className="sr-only">Project chats</SheetTitle>
          <ChatSidebar
            sessions={sessions}
            activeId={activeId}
            actions={actions}
            account={account}
          />
        </SheetContent>
      </Sheet>

      <ChatView
        key={chatId}
        chatId={chatId}
        persisted={!!activeChat}
        initialMessages={activeChat?.messages ?? []}
        initialStack={activeChat?.stack ?? []}
        initialShared={activeChat?.sharedWithTeam ?? false}
        initialContext={context}
        initialAgentPrompt={savedAgentPrompt}
        initialPrompt={
          !activeChat && chatId === promptDraftId
            ? (initialPrompt ?? undefined)
            : undefined
        }
        seedApi={seedApi}
        planInfo={planInfo}
        projectCount={sessions.length}
        headerStart={headerStart}
        onPersisted={onPersisted}
        onTurnFinished={onTurnFinished}
        onUpgrade={openUpgrade}
        onManageProjects={manageProjects}
      />

      <UpgradeDialog
        reason={upgrade?.reason ?? null}
        resetAt={upgrade?.resetAt}
        onOpenChange={(open) => !open && setUpgrade(null)}
        onManageProjects={manageProjects}
      />
    </div>
  )
}
