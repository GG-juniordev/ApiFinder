"use client"

import { Flag, Layers, MessageSquare, ThumbsUp } from "lucide-react"

import { relativeTime } from "@/components/account/plan-pill"
import { WebApiLogo } from "@/components/ai/web-api-logo"
import { ApiLogo } from "@/components/app/api-logo"
import { estimatedMonthlyCost, usd } from "@/lib/ai/stack"
import type { SharedProject, SharedStackItem } from "@/lib/team/types"
import { cn } from "@/lib/utils"

/** Logos shown in the card's summary row before collapsing into "+N". */
const MAX_LOGOS = 6

function StackLogo({
  item,
  className,
}: {
  item: SharedStackItem
  className?: string
}) {
  return item.source === "catalog" ? (
    <ApiLogo name={item.name} logoUrl={item.logoUrl} className={className} />
  ) : (
    <WebApiLogo name={item.name} domain={item.domain} className={className} />
  )
}

/**
 * A shared stack on /team, at a glance: who shared it, the APIs, estimated
 * cost, the team's feedback (👍 and "needs review" counts) and the comment
 * count. The whole card opens the stack panel to edit, react and comment.
 */
export function SharedProjectCard({
  project,
  onOpen,
}: {
  project: SharedProject
  onOpen: (sessionId: string) => void
}) {
  const { stack } = project
  const cost = estimatedMonthlyCost(stack)
  const extra = stack.length - MAX_LOGOS
  const likes = stack.reduce((sum, item) => sum + item.reactions.up, 0)
  const toReview = stack.filter((item) => item.reactions.review > 0).length
  const lastComment = project.comments.at(-1)

  return (
    <article className="group/stack relative flex min-w-0 flex-col rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[border-color,box-shadow] hover:border-foreground/20 hover:shadow-[0_10px_28px_-16px_rgb(0_0_0/0.35)]">
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
            <Layers aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-[15px] font-semibold tracking-tight">
              {/* Stretched button: the whole card opens the stack panel. */}
              <button
                type="button"
                onClick={() => onOpen(project.sessionId)}
                className="text-left outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-sky-500"
              >
                {project.title}
              </button>
            </h3>
            <p className="truncate text-xs text-muted-foreground">
              {project.sharedBy.isYou
                ? "Shared by you"
                : `Shared by ${project.sharedBy.name}`}
              {" · "}
              <time dateTime={project.sharedAt} suppressHydrationWarning>
                {relativeTime(project.sharedAt)}
              </time>
              {project.language && ` · ${project.language}`}
            </p>
          </div>
        </div>

        {stack.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No APIs in this stack yet.
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <ul aria-label="APIs in this stack" className="flex items-center">
              {stack.slice(0, MAX_LOGOS).map((item, i) => (
                <li
                  key={item.id}
                  title={item.name}
                  className={cn(
                    "rounded-[0.6rem] bg-card ring-2 ring-card",
                    i > 0 && "-ml-2"
                  )}
                >
                  <StackLogo item={item} className="size-8" />
                  <span className="sr-only">{item.name}</span>
                </li>
              ))}
              {extra > 0 && (
                <li className="-ml-2 flex size-8 items-center justify-center rounded-[0.6rem] bg-muted text-[11px] font-semibold text-muted-foreground ring-2 ring-card">
                  +{extra}
                </li>
              )}
            </ul>
            <p className="text-right text-xs text-muted-foreground">
              <span className="font-display text-sm font-semibold text-foreground tabular-nums">
                {usd.format(cost.total)}
              </span>
              /mo est.
              {cost.usageBased > 0 && ` + ${cost.usageBased} usage-based`}
            </p>
          </div>
        )}

        {lastComment && (
          <p className="mt-3 line-clamp-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {lastComment.author.isYou ? "You" : lastComment.author.name}:
            </span>{" "}
            {lastComment.body}
          </p>
        )}
      </div>

      {/* Team feedback at a glance */}
      <div className="mt-auto flex items-center gap-4 rounded-b-2xl border-t bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <MessageSquare aria-hidden="true" className="size-3.5" />
          {project.comments.length} comment
          {project.comments.length === 1 ? "" : "s"}
        </span>
        {likes > 0 && (
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
            <ThumbsUp aria-hidden="true" className="size-3.5" />
            {likes}
          </span>
        )}
        {toReview > 0 && (
          <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
            <Flag aria-hidden="true" className="size-3.5" />
            {toReview} to review
          </span>
        )}
        <span className="ml-auto font-medium text-sky-700 transition-colors group-hover/stack:text-sky-600 dark:text-sky-300">
          Open stack →
        </span>
      </div>
    </article>
  )
}
