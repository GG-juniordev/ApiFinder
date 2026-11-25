"use client"

import {
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import Link from "next/link"
import { Menu } from "@base-ui/react/menu"
import {
  Crown,
  Ellipsis,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  SquarePen,
  Trash2,
  X,
} from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { prefetchSearchIndex } from "@/components/app/command-palette"
import { ProfileMenu } from "@/components/app/profile-menu"
import Icon from "@/components/ui/Icon"
import { useModifierKey } from "@/hooks/use-modifier-key"
import type { ChatSessionSummary } from "@/lib/ai/types"
import type { CurrentUser } from "@/lib/auth/dal"
import { marketingFonts } from "@/lib/marketing/fonts"
import type { PlanId } from "@/lib/pricing"
import { cn } from "@/lib/utils"

export type SidebarActions = {
  onNewChat: () => void
  onRename: (id: string, title: string) => void
  onTogglePin: (id: string, pinned: boolean) => void
  onDelete: (id: string) => void
  /** Open the ⌘K API search. */
  onSearchApis: () => void
  /** Called after a link is followed (closes the mobile drawer). */
  onNavigate?: () => void
}

export type SidebarAccount = {
  user: CurrentUser
  plan: PlanId
  /** Free plan saved-project limit; null = unlimited. */
  projectLimit: number | null
  /** Saved project chats right now (optimistic). */
  projectCount: number
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-sky-500"

const iconButton = cn(
  "flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
  focusRing
)

// -----------------------------------------------------------------------------
// Dates: grouped by the browser's local day. The server has no idea of the
// user's timezone, so until hydration everything sits in one "Recent" group.
// -----------------------------------------------------------------------------

const DAY = 24 * 60 * 60 * 1000

function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

const noSubscribe = () => () => {}

/** Local midnight on the client, `null` during SSR / hydration. */
function useStartOfToday() {
  return useSyncExternalStore(noSubscribe, startOfToday, () => null)
}

function groupSessions(sessions: ChatSessionSummary[], today: number | null) {
  const pinned = sessions.filter((s) => s.pinned)
  const rest = sessions.filter((s) => !s.pinned)
  if (today === null) {
    return [
      { label: "Pinned", items: pinned },
      { label: "Recent", items: rest },
    ].filter((g) => g.items.length)
  }
  const buckets = [
    { label: "Today", from: today },
    { label: "Yesterday", from: today - DAY },
    { label: "Previous 7 days", from: today - 7 * DAY },
    { label: "Previous 30 days", from: today - 30 * DAY },
    { label: "Older", from: -Infinity },
  ].map((bucket) => ({ ...bucket, items: [] as ChatSessionSummary[] }))
  for (const session of rest) {
    const at = new Date(session.updatedAt).getTime()
    buckets.find((b) => at >= b.from)!.items.push(session)
  }
  return [{ label: "Pinned", items: pinned }, ...buckets].filter((g) => g.items.length)
}

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" })
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short" })
const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" })

/** Compact "last active" label: 14:05 · Mon · Mar 3. */
function lastActive(iso: string, today: number | null) {
  if (today === null) return null
  const date = new Date(iso)
  const at = date.getTime()
  if (at >= today) return timeFormat.format(date)
  if (at >= today - 6 * DAY) return weekdayFormat.format(date)
  return dateFormat.format(date)
}

// -----------------------------------------------------------------------------
// Chat row
// -----------------------------------------------------------------------------

const menuItem =
  "flex h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 text-sm text-foreground outline-none select-none data-highlighted:bg-muted [&_svg]:size-4 [&_svg]:text-muted-foreground"

function ChatRow({
  session,
  active,
  today,
  actions,
}: {
  session: ChatSessionSummary
  active: boolean
  today: number | null
  actions: SidebarActions
}) {
  const [mode, setMode] = useState<"view" | "rename" | "confirm">("view")
  const [draft, setDraft] = useState(session.title)
  const [menuOpen, setMenuOpen] = useState(false)
  const committed = useRef(false)
  // Rename/Delete swap the row's content, so they run once the menu has
  // finished closing (and returned focus); otherwise focus would land on an
  // element that is being removed and the input would blur immediately.
  const queued = useRef<"rename" | "confirm" | null>(null)

  function onMenuClosed(open: boolean) {
    if (open || !queued.current) return
    const action = queued.current
    queued.current = null
    if (action === "rename") startRename()
    else setMode("confirm")
  }

  function startRename() {
    committed.current = false
    setDraft(session.title)
    setMode("rename")
  }

  function commitRename() {
    if (committed.current) return
    committed.current = true
    const title = draft.replace(/\s+/g, " ").trim()
    if (title && title !== session.title) actions.onRename(session.id, title)
    setMode("view")
  }

  function onRenameKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault()
      commitRename()
    } else if (event.key === "Escape") {
      committed.current = true
      setMode("view")
    }
  }

  if (mode === "rename") {
    return (
      <li className="px-1 py-0.5">
        <label htmlFor={`rename-${session.id}`} className="sr-only">
          Rename chat
        </label>
        <input
          id={`rename-${session.id}`}
          autoFocus
          value={draft}
          maxLength={120}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onRenameKey}
          onBlur={commitRename}
          className="h-8 w-full rounded-md border border-sky-500/50 bg-background px-2 text-sm ring-2 ring-sky-500/20 outline-none"
        />
      </li>
    )
  }

  if (mode === "confirm") {
    return (
      <li className="mx-1 my-0.5 rounded-lg border border-destructive/30 bg-destructive/5 p-2">
        <p className="truncate text-xs text-muted-foreground">
          Delete <span className="font-medium text-foreground">{session.title}</span>?
        </p>
        <div className="mt-2 flex gap-1.5">
          <button
            type="button"
            onClick={() => actions.onDelete(session.id)}
            className={cn(
              "h-7 flex-1 rounded-md bg-destructive px-2 text-xs font-semibold text-white hover:bg-destructive/90",
              focusRing
            )}
          >
            Delete
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => setMode("view")}
            className={cn(
              "h-7 flex-1 rounded-md border bg-background px-2 text-xs font-medium hover:bg-muted",
              focusRing
            )}
          >
            Cancel
          </button>
        </div>
      </li>
    )
  }

  const time = lastActive(session.updatedAt, today)

  return (
    <li
      className={cn(
        "group/row relative flex items-center rounded-lg transition-colors",
        active
          ? "bg-sky-500/10 text-foreground"
          : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
        menuOpen && !active && "bg-muted/70 text-foreground"
      )}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-sky-500"
        />
      )}
      <Link
        href={`/ai?chat=${session.id}`}
        onClick={actions.onNavigate}
        aria-current={active ? "page" : undefined}
        onDoubleClick={(e) => {
          e.preventDefault()
          startRename()
        }}
        className={cn(
          "flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-lg pr-9 pl-2.5 text-sm",
          focusRing
        )}
      >
        {session.seedApi ? (
          <ApiLogo
            name={session.seedApi.name}
            logoUrl={session.seedApi.logoUrl}
            className="size-[18px] rounded-[5px]"
          />
        ) : (
          <MessageSquare aria-hidden="true" className="size-4 shrink-0 opacity-70" />
        )}
        <span className={cn("min-w-0 flex-1 truncate", active && "font-medium")}>
          {session.title}
        </span>
        {session.pinned && (
          <Pin aria-label="Pinned" className="size-3 shrink-0 text-sky-500" />
        )}
      </Link>

      {/* Last active, swapped for the ⋯ menu on hover/focus. */}
      {time && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute right-2.5 text-[11px] text-muted-foreground/70 tabular-nums transition-opacity group-focus-within/row:opacity-0 group-hover/row:opacity-0 pointer-coarse:hidden",
            menuOpen && "opacity-0"
          )}
        >
          {time}
        </span>
      )}

      <Menu.Root
        open={menuOpen}
        onOpenChange={setMenuOpen}
        onOpenChangeComplete={onMenuClosed}
      >
        <Menu.Trigger
          aria-label={`Options for ${session.title}`}
          className={cn(
            "absolute right-1 flex size-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100 hover:bg-background hover:text-foreground data-popup-open:opacity-100 pointer-coarse:opacity-100",
            focusRing
          )}
        >
          <Ellipsis aria-hidden="true" className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner side="bottom" align="end" sideOffset={4} className="z-60">
            <Menu.Popup
              className={cn(
                marketingFonts,
                "w-44 origin-(--transform-origin) rounded-xl border bg-popover p-1 font-text text-popover-foreground shadow-[0_16px_40px_-12px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
              )}
            >
              <Menu.Item className={menuItem} onClick={() => (queued.current = "rename")}>
                <Pencil aria-hidden="true" />
                Rename
              </Menu.Item>
              <Menu.Item
                className={menuItem}
                onClick={() => actions.onTogglePin(session.id, !session.pinned)}
              >
                {session.pinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
                {session.pinned ? "Unpin" : "Pin to top"}
              </Menu.Item>
              <Menu.Separator className="my-1 h-px bg-border" />
              <Menu.Item
                className={cn(
                  menuItem,
                  "text-destructive data-highlighted:bg-destructive/10 [&_svg]:text-destructive"
                )}
                onClick={() => (queued.current = "confirm")}
              >
                <Trash2 aria-hidden="true" />
                Delete
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </li>
  )
}

// -----------------------------------------------------------------------------
// Footer: plan usage + account
// -----------------------------------------------------------------------------

function AccountFooter({ account }: { account: SidebarAccount }) {
  const { user, plan, projectLimit, projectCount } = account
  const limited = projectLimit !== null
  const full = limited && projectCount >= projectLimit
  const usedPct = limited ? Math.min(100, (projectCount / projectLimit) * 100) : 0

  return (
    <div className="space-y-3 border-t p-3">
      {limited && (
        <div className="rounded-xl border bg-background p-3">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-medium">
              <span className="tabular-nums">
                {Math.min(projectCount, projectLimit)} / {projectLimit}
              </span>{" "}
              Free Projects
            </span>
            {full && <span className="text-sky-700 dark:text-sky-300">Limit reached</span>}
          </div>
          <div
            role="progressbar"
            aria-label="Free project chats used"
            aria-valuemin={0}
            aria-valuemax={projectLimit}
            aria-valuenow={Math.min(projectCount, projectLimit)}
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-sky-500 transition-[width] duration-500"
              style={{ width: `${usedPct}%` }}
            />
          </div>
          <Link
            href="/pricing"
            className={cn(
              "mt-2.5 flex h-7 items-center justify-center gap-1.5 rounded-md bg-sky-500/10 text-xs font-semibold text-sky-700 ring-1 ring-sky-500/25 ring-inset hover:bg-sky-500/15 dark:text-sky-300",
              focusRing
            )}
          >
            <Crown aria-hidden="true" className="size-3.5" />
            Upgrade for unlimited projects
          </Link>
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <ProfileMenu user={user} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.name ?? "Your account"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {limited ? user.email : `${plan === "team" ? "Team" : "Pro"} plan · unlimited AI`}
          </p>
        </div>
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Full sidebar
// -----------------------------------------------------------------------------

/**
 * Project chats panel: app navigation (the AI page has no top navbar), new
 * chat, search, date-grouped chats and the account footer.
 */
export function ChatSidebar({
  sessions,
  activeId,
  actions,
  account,
  onCollapse,
}: {
  sessions: ChatSessionSummary[]
  activeId: string | null
  actions: SidebarActions
  account: SidebarAccount
  /** Desktop only: collapse to the icon rail. */
  onCollapse?: () => void
}) {
  const mod = useModifierKey()
  const today = useStartOfToday()
  const [query, setQuery] = useState("")
  const q = query.trim().toLowerCase()

  const filtered = useMemo(
    () => (q ? sessions.filter((s) => s.title.toLowerCase().includes(q)) : sessions),
    [sessions, q]
  )
  const groups = useMemo(() => groupSessions(filtered, today), [filtered, today])

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Brand + tools */}
      <div className="flex h-12 shrink-0 items-center gap-1 border-b pr-2 pl-3">
        <Link
          href="/explore"
          aria-label="API Finder — Explore"
          onClick={actions.onNavigate}
          className={cn("group flex min-w-0 flex-1 items-center gap-2 rounded-lg", focusRing)}
        >
          <Icon
            eager
            className="size-7 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-rotate-6"
          />
          <span className="truncate font-display text-[15px] font-semibold tracking-tight">
            API Finder
          </span>
        </Link>
        <button
          type="button"
          onClick={actions.onSearchApis}
          onPointerEnter={prefetchSearchIndex}
          onFocus={prefetchSearchIndex}
          aria-label="Search APIs"
          aria-keyshortcuts="Meta+K Control+K"
          title={`Search APIs (${mod}K)`}
          className={iconButton}
        >
          <Search aria-hidden="true" className="size-4" />
        </button>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className={iconButton}
          >
            <PanelLeftClose aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>

      {/* New chat + search */}
      <div className="space-y-2 p-3">
        <button
          type="button"
          onClick={actions.onNewChat}
          className={cn(
            "flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-3 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors hover:bg-sky-400 motion-safe:active:translate-y-px",
            focusRing,
            "focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          )}
        >
          <Plus aria-hidden="true" className="size-4" />
          New Project Chat
        </button>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <label htmlFor="chat-search" className="sr-only">
            Search your chats
          </label>
          <input
            id="chat-search"
            type="text"
            role="searchbox"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault()
                setQuery("")
              }
            }}
            placeholder="Search your chats"
            autoComplete="off"
            className="h-8 w-full rounded-lg border bg-background pr-8 pl-8 text-sm placeholder:text-muted-foreground focus-visible:border-sky-500/50 focus-visible:ring-2 focus-visible:ring-sky-500/20 focus-visible:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className={cn(
                "absolute top-1/2 right-1 flex size-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground",
                focusRing
              )}
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          )}
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {q ? `${filtered.length} chat${filtered.length === 1 ? "" : "s"} found` : ""}
        </p>
      </div>

      {/* Chats */}
      <nav aria-label="Project chats" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {groups.length === 0 ? (
          q ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-medium">No matching chats</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Nothing titled &ldquo;{query.trim()}&rdquo;.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center px-4 py-10 text-center">
              <span className="flex size-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
                <MessageSquare aria-hidden="true" className="size-4" />
              </span>
              <p className="mt-3 text-sm font-medium">No project chats yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Describe what you&apos;re building and your chats will be saved here.
              </p>
            </div>
          )
        ) : (
          groups.map((group) => (
            <section key={group.label} aria-label={group.label} className="pb-1">
              <h2 className="sticky top-0 z-10 bg-sidebar/95 px-2.5 pt-3 pb-1.5 font-display text-[10px] font-semibold tracking-wider text-muted-foreground/80 uppercase backdrop-blur-sm">
                {group.label}
                {q && <span className="ml-1 tabular-nums">· {group.items.length}</span>}
              </h2>
              <ul className="space-y-px">
                {group.items.map((session) => (
                  <ChatRow
                    key={session.id}
                    session={session}
                    active={session.id === activeId}
                    today={today}
                    actions={actions}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
      </nav>

      <AccountFooter account={account} />
    </div>
  )
}

// -----------------------------------------------------------------------------
// Collapsed rail (desktop)
// -----------------------------------------------------------------------------

function RailButton({
  label,
  onClick,
  children,
  onPointerEnter,
}: {
  label: string
  onClick: () => void
  children: ReactNode
  onPointerEnter?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={onPointerEnter}
      aria-label={label}
      title={label}
      className={cn(iconButton, "size-9 rounded-lg")}
    >
      {children}
    </button>
  )
}

/** Slim icon rail shown when the desktop sidebar is collapsed. */
export function SidebarRail({
  actions,
  account,
  onExpand,
}: {
  actions: SidebarActions
  account: SidebarAccount
  onExpand: () => void
}) {
  const mod = useModifierKey()
  const { projectLimit, projectCount } = account
  return (
    <div className="flex h-full flex-col items-center gap-1 py-2">
      <Link
        href="/explore"
        aria-label="API Finder — Explore"
        title="API Finder — Explore"
        className={cn("mb-1 flex size-9 items-center justify-center rounded-lg", focusRing)}
      >
        <Icon eager className="size-7" />
      </Link>
      <RailButton label="Expand sidebar" onClick={onExpand}>
        <PanelLeftOpen aria-hidden="true" className="size-4" />
      </RailButton>
      <RailButton label="New Project Chat" onClick={actions.onNewChat}>
        <SquarePen aria-hidden="true" className="size-4" />
      </RailButton>
      <RailButton
        label={`Search APIs (${mod}K)`}
        onClick={actions.onSearchApis}
        onPointerEnter={prefetchSearchIndex}
      >
        <Search aria-hidden="true" className="size-4" />
      </RailButton>

      <div className="mt-auto flex flex-col items-center gap-2">
        {projectLimit !== null && (
          <Link
            href="/pricing"
            title={`${Math.min(projectCount, projectLimit)} / ${projectLimit} Free Projects · Upgrade`}
            aria-label={`${Math.min(projectCount, projectLimit)} of ${projectLimit} free projects used. Upgrade to Pro`}
            className={cn(
              "flex size-9 items-center justify-center rounded-lg text-sky-600 hover:bg-sky-500/10 dark:text-sky-300",
              focusRing
            )}
          >
            <Crown aria-hidden="true" className="size-4" />
          </Link>
        )}
        <ProfileMenu user={account.user} />
      </div>
    </div>
  )
}
