"use client"

import {
  useMemo,
  useOptimistic,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
} from "react"
import Link from "next/link"
import { toast } from "sonner"
import {
  ArrowUpRight,
  Flag,
  Layers,
  Loader2,
  MessageSquare,
  Plus,
  Search,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react"

import { relativeTime } from "@/components/account/plan-pill"
import { WebApiLogo } from "@/components/ai/web-api-logo"
import { CopyButton } from "@/components/api-detail/copy-button"
import { prefetchSearchIndex } from "@/components/app/command-palette"
import { ApiLogo } from "@/components/app/api-logo"
import { Avatar } from "@/components/app/profile-menu"
import { ActionTooltip } from "@/components/explore/action-tooltip"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { TIER_LABELS } from "@/lib/ai/schemas"
import { combinedInstalls, estimatedMonthlyCost, usd } from "@/lib/ai/stack"
import type { ApiSearchItem } from "@/lib/apis/types"
import { marketingFonts } from "@/lib/marketing/fonts"
import {
  addApiToSharedStack,
  addStackComment,
  deleteStackComment,
  reactToStackItem,
  removeFromSharedStack,
} from "@/lib/team/actions"
import type {
  ReactionSummary,
  SharedProject,
  SharedStackItem,
  StackComment,
  StackReaction,
} from "@/lib/team/types"
import { cn } from "@/lib/utils"

const REACTIONS: {
  value: StackReaction
  label: string
  icon: typeof ThumbsUp
  active: string
}[] = [
  {
    value: "up",
    label: "Looks good",
    icon: ThumbsUp,
    active:
      "bg-emerald-500/12 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300",
  },
  {
    value: "down",
    label: "Not a fit",
    icon: ThumbsDown,
    active: "bg-rose-500/12 text-rose-700 ring-rose-500/30 dark:text-rose-300",
  },
  {
    value: "review",
    label: "Needs review",
    icon: Flag,
    active:
      "bg-amber-500/12 text-amber-700 ring-amber-500/30 dark:text-amber-300",
  },
]

function costLabel(item: SharedStackItem) {
  if (item.estMonthlyCostUsd === null) return "usage-based"
  if (item.estMonthlyCostUsd === 0) return "free"
  return `~${usd.format(item.estMonthlyCostUsd)}/mo`
}

/**
 * A shared stack, opened from its card on /team: the whole team can add and
 * remove APIs, react to each one (👍 / 👎 / needs review) and discuss the
 * stack in a comment thread. Data comes from the page (refreshed by each
 * action); reactions update optimistically.
 */
export function SharedStackPanel({
  project,
  open,
  onOpenChange,
  canEdit,
  isTeamOwner,
  onUnshare,
}: {
  project: SharedProject | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The team's plan is active (edits, reactions and comments allowed). */
  canEdit: boolean
  /** Team owners can delete anyone's comments. */
  isTeamOwner: boolean
  onUnshare: (sessionId: string) => Promise<void>
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn(marketingFonts, "w-full gap-0 font-text sm:max-w-lg")}
      >
        {project ? (
          <PanelBody
            // Fresh state per stack (search text, draft comment).
            key={project.sessionId}
            project={project}
            canEdit={canEdit}
            isTeamOwner={isTeamOwner}
            onUnshare={onUnshare}
            onClose={() => onOpenChange(false)}
          />
        ) : (
          <SheetHeader>
            <SheetTitle>Stack not found</SheetTitle>
            <SheetDescription>
              It may have been unshared. Close this panel to see the current
              stacks.
            </SheetDescription>
          </SheetHeader>
        )}
      </SheetContent>
    </Sheet>
  )
}

function PanelBody({
  project,
  canEdit,
  isTeamOwner,
  onUnshare,
  onClose,
}: {
  project: SharedProject
  canEdit: boolean
  isTeamOwner: boolean
  onUnshare: (sessionId: string) => Promise<void>
  onClose: () => void
}) {
  const { stack } = project
  const cost = estimatedMonthlyCost(stack)
  const installs = combinedInstalls(stack)
  const allCommands = installs.flatMap((g) => g.commands).join("\n")
  const mine = project.sharedBy.isYou
  const [unsharing, startUnshare] = useTransition()

  return (
    <>
      <SheetHeader className="border-b pr-12">
        <SheetTitle className="flex items-center gap-2 font-display text-base">
          <Layers aria-hidden="true" className="size-4 shrink-0 text-sky-500" />
          <span className="truncate">{project.title}</span>
        </SheetTitle>
        <SheetDescription>
          {mine ? "Shared by you" : `Shared by ${project.sharedBy.name}`} ·{" "}
          <span suppressHydrationWarning>{relativeTime(project.sharedAt)}</span>
          {project.language && ` · ${project.language}`}
        </SheetDescription>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 items-center gap-1 rounded-md bg-muted px-2 text-xs text-muted-foreground">
            <span className="font-display font-semibold text-foreground tabular-nums">
              {usd.format(cost.total)}
            </span>
            /mo est.
            {cost.usageBased > 0 && ` + ${cost.usageBased} usage-based`}
          </span>
          {mine && (
            <>
              <Link
                href={`/ai?chat=${project.sessionId}`}
                className="inline-flex h-7 items-center gap-1 rounded-md border bg-background px-2 text-xs font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <span>Open chat</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
              <button
                type="button"
                disabled={unsharing}
                onClick={() =>
                  startUnshare(async () => {
                    await onUnshare(project.sessionId)
                    onClose()
                  })
                }
                className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-60"
              >
                {unsharing && (
                  <Loader2
                    aria-hidden="true"
                    className="size-3.5 animate-spin"
                  />
                )}
                <span>Stop sharing</span>
              </button>
            </>
          )}
        </div>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto">
        {/* ------------------------------ APIs ------------------------------ */}
        <section aria-labelledby="stack-apis" className="px-4 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3
              id="stack-apis"
              className="font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase"
            >
              APIs · {stack.length}
            </h3>
          </div>

          {canEdit && (
            <AddApi
              sessionId={project.sessionId}
              inStack={new Set(stack.flatMap((i) => (i.slug ? [i.slug] : [])))}
            />
          )}

          {stack.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No APIs yet. Add one above.
            </p>
          ) : (
            <ul className="mt-2 divide-y">
              {stack.map((item) => (
                <StackRow
                  key={item.id}
                  item={item}
                  sessionId={project.sessionId}
                  canEdit={canEdit}
                />
              ))}
            </ul>
          )}

          {installs.length > 0 && (
            <div className="mt-3 rounded-xl bg-zinc-950 p-3 ring-1 ring-white/10">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-display text-[11px] tracking-wide text-zinc-400 uppercase">
                  Install everything
                </span>
                <CopyButton
                  value={allCommands}
                  label="Copy all install commands"
                  tone="onDark"
                />
              </div>
              {installs.map((group) => (
                <div key={group.language} className="mt-1.5">
                  {installs.length > 1 && (
                    <p className="text-[11px] text-zinc-500">
                      {group.language}
                    </p>
                  )}
                  {group.commands.map((command) => (
                    <code
                      key={command}
                      className="block font-display text-xs leading-relaxed break-all whitespace-pre-wrap text-zinc-100"
                    >
                      <span className="text-sky-400 select-none">$ </span>
                      {command}
                    </code>
                  ))}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ---------------------------- Comments ---------------------------- */}
        <Comments
          sessionId={project.sessionId}
          comments={project.comments}
          canComment={canEdit}
          isTeamOwner={isTeamOwner}
        />
      </div>
    </>
  )
}

// -----------------------------------------------------------------------------
// One API: reactions and remove
// -----------------------------------------------------------------------------

function reactionReducer(
  current: ReactionSummary,
  next: StackReaction | null
): ReactionSummary {
  const updated = { ...current }
  if (current.mine) updated[current.mine] -= 1
  if (next) updated[next] += 1
  updated.mine = next
  return updated
}

function StackRow({
  item,
  sessionId,
  canEdit,
}: {
  item: SharedStackItem
  sessionId: string
  canEdit: boolean
}) {
  const [reactions, setOptimistic] = useOptimistic(
    item.reactions,
    reactionReducer
  )
  const [, startReacting] = useTransition()
  const [removing, startRemoving] = useTransition()

  function react(value: StackReaction) {
    const next = reactions.mine === value ? null : value
    startReacting(async () => {
      setOptimistic(next)
      const result = await reactToStackItem(sessionId, item.id, next)
      if (!result.ok) toast.error(result.error)
    })
  }

  function remove() {
    startRemoving(async () => {
      const result = await removeFromSharedStack(sessionId, item.id)
      if (!result.ok) toast.error(result.error)
      else toast.success(`${item.name} removed from the stack.`)
    })
  }

  const whoReacted = (value: StackReaction) =>
    reactions.people
      .filter((p) => p.reaction === value)
      .map((p) => p.name)
      .join(", ")

  return (
    <li className={cn("py-3", removing && "opacity-50")}>
      <div className="flex items-center gap-3">
        {item.source === "catalog" ? (
          <ApiLogo name={item.name} logoUrl={item.logoUrl} className="size-9" />
        ) : (
          <WebApiLogo
            name={item.name}
            domain={item.domain}
            className="size-9"
          />
        )}
        <div className="min-w-0 flex-1">
          {item.slug ? (
            <Link
              href={`/api/${item.slug}`}
              className="block truncate font-display text-sm font-semibold tracking-tight outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {item.name}
            </Link>
          ) : (
            <a
              href={item.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-0.5 font-display text-sm font-semibold tracking-tight outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <span className="truncate">{item.name}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
            </a>
          )}
          <p className="truncate text-xs text-muted-foreground">
            {TIER_LABELS[item.tier]} · {costLabel(item)}
            {item.addedBy && ` · added by ${item.addedBy}`}
          </p>
        </div>
        {canEdit && (
          <ActionTooltip label="Remove from stack">
            <button
              type="button"
              onClick={remove}
              disabled={removing}
              aria-label={`Remove ${item.name} from the stack`}
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {removing ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Trash2 aria-hidden="true" className="size-4" />
              )}
            </button>
          </ActionTooltip>
        )}
      </div>

      {/* Quick feedback */}
      <div
        role="group"
        aria-label={`Feedback on ${item.name}`}
        className="mt-2 ml-12 flex flex-wrap items-center gap-1.5"
      >
        {REACTIONS.map(({ value, label, icon: ReactionIcon, active }) => {
          const count = reactions[value]
          const selected = reactions.mine === value
          const names = whoReacted(value)
          return (
            <ActionTooltip
              key={value}
              label={names ? `${label}: ${names}` : label}
            >
              <button
                type="button"
                onClick={() => react(value)}
                disabled={!canEdit}
                aria-pressed={selected}
                aria-label={`${label}${count ? ` (${count})` : ""}`}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs font-medium ring-1 transition-colors outline-none ring-inset focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-default",
                  selected
                    ? active
                    : count > 0
                      ? "bg-muted/60 text-foreground ring-border hover:bg-muted"
                      : "text-muted-foreground ring-border hover:bg-muted hover:text-foreground"
                )}
              >
                <ReactionIcon aria-hidden="true" className="size-3.5" />
                {count > 0 && <span className="tabular-nums">{count}</span>}
                {value === "review" && count === 0 && <span>Review</span>}
              </button>
            </ActionTooltip>
          )
        })}
      </div>
    </li>
  )
}

// -----------------------------------------------------------------------------
// Add a catalog API
// -----------------------------------------------------------------------------

function AddApi({
  sessionId,
  inStack,
}: {
  sessionId: string
  /** Slugs already in the stack. */
  inStack: Set<string>
}) {
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState<ApiSearchItem[] | null>(null)
  const [focused, setFocused] = useState(false)
  const [adding, setAdding] = useState<string | null>(null)
  const [, startAdding] = useTransition()
  const inputRef = useRef<HTMLInputElement>(null)

  function load() {
    if (index) return
    void prefetchSearchIndex().then(setIndex)
  }

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!index || q.length < 1) return []
    return index
      .filter(
        (api) =>
          !inStack.has(api.slug) &&
          (api.name.toLowerCase().includes(q) ||
            api.category.toLowerCase().includes(q) ||
            api.tagline.toLowerCase().includes(q))
      )
      .sort(
        (a, b) =>
          Number(b.name.toLowerCase().startsWith(q)) -
          Number(a.name.toLowerCase().startsWith(q))
      )
      .slice(0, 6)
  }, [index, query, inStack])

  function add(api: ApiSearchItem) {
    setAdding(api.slug)
    startAdding(async () => {
      const result = await addApiToSharedStack(sessionId, api.slug)
      setAdding(null)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(`${api.name} added to the stack.`)
      setQuery("")
      inputRef.current?.focus()
    })
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && results[0]) {
      event.preventDefault()
      add(results[0])
    }
    if (event.key === "Escape" && query) {
      event.preventDefault()
      event.stopPropagation()
      setQuery("")
    }
  }

  const showResults = focused && query.trim().length > 0

  return (
    <div className="relative mt-2">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => {
          setFocused(true)
          load()
        }}
        onPointerEnter={load}
        // Let a click on a result land before the list closes.
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        onKeyDown={onKeyDown}
        placeholder="Add an API from the catalog…"
        aria-label="Add an API to this stack"
        role="combobox"
        aria-expanded={showResults}
        aria-controls="add-api-results"
        className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm shadow-xs outline-none placeholder:text-muted-foreground/70 focus-visible:border-sky-500/60 focus-visible:ring-3 focus-visible:ring-sky-500/15 dark:bg-input/20"
      />
      {showResults && (
        <ul
          id="add-api-results"
          role="listbox"
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-xl border bg-popover p-1 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.35)]"
        >
          {!index ? (
            <li className="flex items-center gap-2 px-2.5 py-2 text-sm text-muted-foreground">
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              Loading the catalog…
            </li>
          ) : results.length === 0 ? (
            <li className="px-2.5 py-2 text-sm text-muted-foreground">
              No matching APIs (or they&apos;re already in the stack).
            </li>
          ) : (
            results.map((api) => (
              <li key={api.slug} role="option" aria-selected={false}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => add(api)}
                  disabled={adding !== null}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left outline-none hover:bg-muted focus-visible:bg-muted disabled:opacity-60"
                >
                  <ApiLogo
                    name={api.name}
                    logoUrl={api.logoUrl}
                    className="size-7"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {api.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {api.category} · {api.pricing}
                    </span>
                  </span>
                  {adding === api.slug ? (
                    <Loader2
                      aria-hidden="true"
                      className="size-4 shrink-0 animate-spin text-muted-foreground"
                    />
                  ) : (
                    <Plus
                      aria-hidden="true"
                      className="size-4 shrink-0 text-sky-500"
                    />
                  )}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

// -----------------------------------------------------------------------------
// Comment thread
// -----------------------------------------------------------------------------

function Comments({
  sessionId,
  comments,
  canComment,
  isTeamOwner,
}: {
  sessionId: string
  comments: StackComment[]
  canComment: boolean
  isTeamOwner: boolean
}) {
  const [draft, setDraft] = useState("")
  const [posting, startPosting] = useTransition()
  const [deleting, setDeleting] = useState<string | null>(null)
  const [, startDeleting] = useTransition()

  function post() {
    const body = draft.trim()
    if (!body) return
    startPosting(async () => {
      const result = await addStackComment(sessionId, body)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setDraft("")
    })
  }

  function remove(comment: StackComment) {
    setDeleting(comment.id)
    startDeleting(async () => {
      const result = await deleteStackComment(comment.id)
      setDeleting(null)
      if (!result.ok) toast.error(result.error)
    })
  }

  return (
    <section
      aria-labelledby="stack-comments"
      className="mt-4 border-t px-4 pt-4 pb-4"
    >
      <h3
        id="stack-comments"
        className="flex items-center gap-1.5 font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase"
      >
        <MessageSquare aria-hidden="true" className="size-3.5" />
        Discussion · {comments.length}
      </h3>

      {comments.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          No comments yet. Ask a question or share feedback on this stack.
        </p>
      ) : (
        <ol className="mt-3 space-y-4">
          {comments.map((comment) => (
            <li key={comment.id} className="group/comment flex gap-2.5">
              <Avatar
                user={{
                  id: comment.author.userId,
                  name: comment.author.name,
                  email: null,
                  avatarUrl: comment.author.avatarUrl,
                }}
                className="size-7 shrink-0 text-[11px]"
              />
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline gap-1.5 text-xs">
                  <span className="font-semibold text-foreground">
                    {comment.author.isYou ? "You" : comment.author.name}
                  </span>
                  <time
                    dateTime={comment.createdAt}
                    suppressHydrationWarning
                    className="text-muted-foreground"
                  >
                    {relativeTime(comment.createdAt)}
                  </time>
                </p>
                <p
                  className={cn(
                    "mt-0.5 text-sm leading-relaxed wrap-break-word whitespace-pre-wrap text-foreground/90",
                    deleting === comment.id && "opacity-50"
                  )}
                >
                  {comment.body}
                </p>
              </div>
              {(comment.author.isYou || isTeamOwner) && (
                <ActionTooltip label="Delete comment">
                  <button
                    type="button"
                    onClick={() => remove(comment)}
                    disabled={deleting === comment.id}
                    aria-label="Delete comment"
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-[opacity,color] outline-none group-hover/comment:opacity-100 hover:text-destructive focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-sky-500 [@media(hover:none)]:opacity-100"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </ActionTooltip>
              )}
            </li>
          ))}
        </ol>
      )}

      {canComment && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            post()
          }}
          className="mt-4 rounded-xl border bg-background focus-within:border-sky-500/60 focus-within:ring-3 focus-within:ring-sky-500/15 dark:bg-input/20"
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                post()
              }
            }}
            rows={2}
            maxLength={2000}
            placeholder="Leave feedback for the team…"
            aria-label="Comment"
            className="block w-full resize-none bg-transparent px-3 pt-2.5 text-sm outline-none placeholder:text-muted-foreground/70"
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            <span className="pl-1 text-[11px] text-muted-foreground">
              Ctrl/⌘ + Enter to send
            </span>
            <button
              type="submit"
              disabled={posting || !draft.trim()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-sky-500 px-3 text-xs font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
            >
              {posting ? (
                <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
              ) : (
                <Send aria-hidden="true" className="size-3.5" />
              )}
              <span>Comment</span>
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
