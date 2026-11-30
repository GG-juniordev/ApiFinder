"use client"

import type { ReactNode } from "react"
import { ArrowRight, Boxes, Inbox, MessagesSquare, UserPlus, Users } from "lucide-react"

import { RelativeTime } from "@/components/admin/admin-ui"
import type { AdminActivity, AdminStats } from "@/lib/admin/schemas"
import { cn } from "@/lib/utils"

const nf = new Intl.NumberFormat("en")

function Kpi({
  label,
  value,
  icon,
  detail,
  tone = "default",
  action,
}: {
  label: string
  value: number
  icon: ReactNode
  detail: ReactNode
  tone?: "default" | "attention"
  action?: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-xl border bg-card p-4 sm:p-5",
        tone === "attention" ? "border-amber-500/40 bg-amber-500/[0.04]" : "border-border"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        <span
          className={cn(
            "flex size-7 items-center justify-center rounded-md [&_svg]:size-3.5",
            tone === "attention"
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              : "bg-sky-500/10 text-sky-600 dark:text-sky-400"
          )}
        >
          {icon}
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tracking-tight tabular-nums">{nf.format(value)}</p>
      <div className="mt-1.5 flex min-h-5 flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
        <span>{detail}</span>
        {action}
      </div>
    </div>
  )
}

export function OverviewPanel({
  stats,
  activity,
  onReview,
}: {
  stats: AdminStats
  activity: AdminActivity[]
  onReview: () => void
}) {
  const pending = stats.submissions.pending

  return (
    <div className="space-y-8">
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi
          label="Users"
          value={stats.users.total}
          icon={<Users aria-hidden="true" />}
          detail={`${nf.format(stats.users.explorer)} free · ${nf.format(stats.users.pro)} Pro · ${nf.format(stats.users.team)} Team`}
        />
        <Kpi
          label="Published APIs"
          value={stats.apis.total}
          icon={<Boxes aria-hidden="true" />}
          detail={`${stats.apis.featured} featured · ${stats.apis.sponsored} sponsored`}
        />
        <Kpi
          label="Pending submissions"
          value={pending}
          tone={pending > 0 ? "attention" : "default"}
          icon={<Inbox aria-hidden="true" />}
          detail={`${nf.format(stats.submissions.total)} total`}
          action={
            pending > 0 ? (
              <button
                type="button"
                onClick={onReview}
                className="inline-flex items-center gap-1 rounded-sm font-medium text-amber-700 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-amber-300"
              >
                Review
                <ArrowRight aria-hidden="true" className="size-3" />
              </button>
            ) : null
          }
        />
        <Kpi
          label="AI project chats"
          value={stats.ai.chats}
          icon={<MessagesSquare aria-hidden="true" />}
          detail={`${nf.format(stats.ai.messages)} messages`}
        />
      </section>

      <section aria-labelledby="activity-title">
        <h2 id="activity-title" className="font-display text-sm font-semibold">
          Recent activity
        </h2>
        {activity.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            No signups or submissions yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {activity.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full [&_svg]:size-4",
                    item.kind === "signup"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                  )}
                >
                  {item.kind === "signup" ? <UserPlus aria-hidden="true" /> : <Inbox aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">
                    <span className="font-medium">{item.title}</span>
                    <span className="text-muted-foreground">
                      {item.kind === "signup" ? " signed up" : " was submitted"}
                    </span>
                  </p>
                  {item.detail && <p className="truncate text-xs text-muted-foreground">{item.detail}</p>}
                </div>
                <RelativeTime iso={item.at} className="shrink-0 text-xs text-muted-foreground tabular-nums" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
