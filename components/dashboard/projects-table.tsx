"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  ArrowRight,
  ChevronDown,
  Code2,
  Layers,
  Loader2,
  MessageSquare,
  Package,
  Plus,
  Sparkles,
  Terminal,
  Trash2,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"

import { relativeTime } from "@/components/account/plan-pill"
import { Modal } from "@/components/ui/modal"
import type { RecentChat } from "@/lib/account/types"
import { deleteChat } from "@/lib/ai/actions"
import { budgetLabel, languageLabel, packageManagerInfo } from "@/lib/ai/context"
import { cn } from "@/lib/utils"

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-sky-500"

/** Rows shown before "Show all". */
const COLLAPSED_ROWS = 5

function Badge({ icon: BadgeIcon, children, accent }: { icon: typeof Code2; children: React.ReactNode; accent?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-md px-1.5 text-[11px] whitespace-nowrap ring-1 ring-inset",
        accent
          ? "bg-sky-500/10 text-sky-700 ring-sky-500/25 dark:text-sky-300"
          : "bg-background text-muted-foreground ring-slate-200/80 dark:ring-zinc-800/80"
      )}
    >
      <BadgeIcon aria-hidden="true" className="size-3" />
      {children}
    </span>
  )
}

/**
 * The user's AI project chats: stack badges, API count, last activity, and
 * quick actions (open in the AI Workspace, delete with confirmation).
 */
export function ProjectsTable({
  projects,
  total,
  canCreate,
}: {
  projects: RecentChat[]
  /** All saved projects (the list may show only the most recent ones). */
  total: number
  /** False when the free plan's project limit is reached. */
  canCreate: boolean
}) {
  const router = useRouter()
  const reduceMotion = useReducedMotion()
  const [items, setItems] = useState(projects)
  const [confirming, setConfirming] = useState<RecentChat | null>(null)
  const [pending, startTransition] = useTransition()
  const [expanded, setExpanded] = useState(false)
  const collapsible = !expanded && items.length > COLLAPSED_ROWS

  function remove(project: RecentChat) {
    startTransition(async () => {
      const result = await deleteChat(project.id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setItems((list) => list.filter((p) => p.id !== project.id))
      setConfirming(null)
      toast.success(`Deleted "${project.title}".`)
      // Refresh the quota cards (project count).
      router.refresh()
    })
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
          <Sparkles aria-hidden="true" className="size-5" />
        </span>
        <p className="mt-4 text-sm font-semibold tracking-tight">No projects yet</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Start architecting your stack with AI: describe what you&apos;re building and get
          tiered API recommendations, install commands and a coding-agent setup prompt.
        </p>
        <Link
          href="/ai"
          className={cn(
            "mt-6 inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors hover:bg-sky-400",
            focusRing
          )}
        >
          Start a new AI project
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    )
  }

  // Columns follow the card's width, not the viewport's: on the dashboard the
  // table sits in a narrow column where four columns would crush the titles.
  return (
    <div className="@container">
      {/* Column headings (wide card) */}
      <div className="sticky top-0 z-10 hidden grid-cols-[minmax(0,1fr)_88px_104px_148px] gap-4 border-b border-slate-200/80 bg-card px-5 py-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase @2xl:grid dark:border-zinc-800/80">
        <span>Project</span>
        <span>Stack</span>
        <span>Updated</span>
        <span className="sr-only">Actions</span>
      </div>

      <ul className="divide-y divide-slate-200/80 dark:divide-zinc-800/80">
        <AnimatePresence initial={false}>
          {items.map((project, index) => {
            const pm = packageManagerInfo(project.language, project.packageManager)
            return (
              <motion.li
                key={project.id}
                layout={!reduceMotion}
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0, transition: { delay: Math.min(index, 8) * 0.03 } }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={cn(
                  "group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 overflow-hidden px-4 py-3.5 @sm:gap-x-4 @sm:px-5 transition-colors hover:bg-muted/30 @2xl:grid-cols-[minmax(0,1fr)_88px_104px_148px]",
                  // Last: tailwind-merge keeps the later of `grid` / `hidden`.
                  collapsible && index >= COLLAPSED_ROWS && "hidden"
                )}
              >
                {/* Project */}
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground ring-1 ring-slate-200/80 ring-inset dark:ring-zinc-800/80">
                    <MessageSquare aria-hidden="true" className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/ai?chat=${project.id}`}
                      className={cn("block truncate text-sm font-medium hover:underline", focusRing)}
                    >
                      {project.title}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      {project.language ? (
                        <Badge icon={Code2}>{languageLabel(project.language)}</Badge>
                      ) : null}
                      {pm && <Badge icon={Package}>{pm.label}</Badge>}
                      {project.budget && <Badge icon={Wallet}>{budgetLabel(project.budget)}</Badge>}
                      {!project.language && !project.budget && (
                        <span className="text-[11px] text-muted-foreground">No stack chosen yet</span>
                      )}
                      {project.hasAgentPrompt && (
                        <Badge icon={Terminal} accent>
                          Prompt ready
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* APIs in stack */}
                <p className="hidden items-center gap-1.5 text-sm tabular-nums @2xl:flex">
                  <Layers aria-hidden="true" className="size-3.5 text-muted-foreground" />
                  {project.stackCount}
                  <span className="text-xs text-muted-foreground">
                    API{project.stackCount === 1 ? "" : "s"}
                  </span>
                </p>

                {/* Updated */}
                <p className="hidden text-xs text-muted-foreground tabular-nums @2xl:block" suppressHydrationWarning>
                  {relativeTime(project.updatedAt)}
                </p>

                {/* Actions */}
                <div className="flex items-center justify-end gap-1">
                  {/* Just the arrow in a narrow card: the title is the same link. */}
                  <Link
                    href={`/ai?chat=${project.id}`}
                    aria-label={`Open ${project.title} in the AI Workspace`}
                    className={cn(
                      "inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-md text-xs font-medium whitespace-nowrap text-sky-700 transition-colors hover:bg-sky-500/10 @sm:px-2.5 dark:text-sky-300",
                      focusRing
                    )}
                  >
                    <span className="hidden @sm:inline">Open in AI</span>
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirming(project)}
                    aria-label={`Delete ${project.title}`}
                    title="Delete project"
                    className={cn(
                      "flex size-8 items-center justify-center rounded-md text-muted-foreground transition-[color,background-color,opacity] hover:bg-destructive/10 hover:text-destructive @2xl:opacity-0 @2xl:group-focus-within:opacity-100 @2xl:group-hover:opacity-100 pointer-coarse:opacity-100",
                      focusRing
                    )}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                </div>

                {/* Meta line (narrow card) */}
                <p className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-11 text-xs text-muted-foreground tabular-nums @2xl:hidden" suppressHydrationWarning>
                  <span className="inline-flex items-center gap-1">
                    <Layers aria-hidden="true" className="size-3" />
                    {project.stackCount} API{project.stackCount === 1 ? "" : "s"}
                  </span>
                  <span>Updated {relativeTime(project.updatedAt)}</span>
                </p>
              </motion.li>
            )
          })}
        </AnimatePresence>
        {/* A short list invites the next project instead of leaving a gap. */}
        {canCreate && items.length < 4 && (
          <li>
            <Link
              href="/ai"
              className={cn(
                "group flex items-center gap-3 px-5 py-3.5 text-sm text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground",
                focusRing,
                "focus-visible:ring-inset"
              )}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 transition-colors group-hover:border-sky-500/60 group-hover:text-sky-600 dark:border-zinc-700 dark:group-hover:text-sky-300">
                <Plus aria-hidden="true" className="size-3.5" />
              </span>
              <span>
                Start a new AI project
                <span className="ml-2 hidden text-xs text-muted-foreground @md:inline">
                  Describe an idea and get a tiered API stack
                </span>
              </span>
            </Link>
          </li>
        )}
      </ul>

      {collapsible && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className={cn(
            "flex h-10 w-full items-center justify-center gap-1 border-t border-slate-200/80 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground dark:border-zinc-800/80",
            focusRing,
            "focus-visible:ring-inset"
          )}
        >
          Show all {items.length} projects
          <ChevronDown aria-hidden="true" className="size-3.5" />
        </button>
      )}

      {total > items.length && (
        <div className="border-t border-slate-200/80 px-5 py-3 text-xs text-muted-foreground dark:border-zinc-800/80">
          Showing your {items.length} most recent of {total} projects ·{" "}
          <Link href="/ai" className={cn("font-medium text-foreground hover:underline", focusRing)}>
            See all in the AI Workspace
          </Link>
        </div>
      )}

      <Modal
        open={confirming !== null}
        onOpenChange={(open) => !open && !pending && setConfirming(null)}
        icon={
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <Trash2 aria-hidden="true" className="size-5" />
          </span>
        }
        title="Delete this project?"
        description={
          confirming
            ? `"${confirming.title}" will be deleted with its messages, Project Stack and agent prompt. This can't be undone.`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirming(null)}
              disabled={pending}
              className={cn(
                "inline-flex h-9 items-center justify-center rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted disabled:opacity-60",
                focusRing
              )}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => confirming && remove(confirming)}
              disabled={pending}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-destructive px-4 text-sm font-semibold text-white outline-none hover:bg-destructive/90 focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:ring-offset-popover disabled:opacity-60"
            >
              {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
              Delete project
            </button>
          </>
        }
      />
    </div>
  )
}
