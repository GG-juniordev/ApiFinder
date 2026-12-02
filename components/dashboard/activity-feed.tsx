import Link from "next/link"
import {
  Bookmark,
  Check,
  Layers,
  MessageSquarePlus,
  Send,
  Terminal,
  X,
} from "lucide-react"

import { relativeTime } from "@/components/account/plan-pill"
import { ApiLogo } from "@/components/app/api-logo"
import type { ActivityItem, ActivityKind } from "@/lib/account/queries"
import { cn } from "@/lib/utils"

/** Each row reads "{verb} {subject}{suffix}". */
const KINDS: Record<
  ActivityKind,
  { icon: typeof Layers; verb: string; suffix?: string; tint: string }
> = {
  project: {
    icon: MessageSquarePlus,
    verb: "Started project",
    tint: "bg-sky-500/10 text-sky-600 ring-sky-500/25 dark:text-sky-300",
  },
  stack: {
    icon: Layers,
    verb: "Added",
    tint: "bg-violet-500/10 text-violet-600 ring-violet-500/25 dark:text-violet-300",
  },
  prompt: {
    icon: Terminal,
    verb: "Generated agent prompt for",
    tint: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/25 dark:text-emerald-300",
  },
  saved: {
    icon: Bookmark,
    verb: "Saved",
    tint: "bg-amber-500/10 text-amber-600 ring-amber-500/25 dark:text-amber-300",
  },
  submission: {
    icon: Send,
    verb: "Submitted",
    suffix: " for review",
    tint: "bg-zinc-500/10 text-zinc-600 ring-zinc-500/25 dark:text-zinc-300",
  },
  approved: {
    icon: Check,
    verb: "",
    suffix: " was approved",
    tint: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/25 dark:text-emerald-300",
  },
  rejected: {
    icon: X,
    verb: "",
    suffix: " wasn't accepted",
    tint: "bg-zinc-500/10 text-zinc-600 ring-zinc-500/25 dark:text-zinc-300",
  },
}

/** Vertical timeline of the user's latest actions. */
export function ActivityFeed({ items, now }: { items: ActivityItem[]; now: number }) {
  if (items.length === 0) {
    return (
      <p className="px-5 py-8 text-center text-sm text-muted-foreground">
        Your activity will show up here as you save APIs, build projects and submit APIs.
      </p>
    )
  }

  return (
    <ol className="relative px-4 py-2.5 sm:px-5 sm:py-3">
      {/* Timeline rule behind the icons */}
      <span
        aria-hidden="true"
        className="absolute top-6 bottom-6 left-[1.9rem] w-px sm:left-[2.15rem] bg-slate-200/80 dark:bg-zinc-800/80"
      />
      {items.map((item) => {
        const kind = KINDS[item.kind]
        const KindIcon = kind.icon
        return (
          <li key={item.id} className="relative">
            <Link
              href={item.href}
              className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <span
                className={cn(
                  "relative flex size-7 shrink-0 items-center justify-center rounded-full bg-card ring-1 ring-inset",
                  kind.tint
                )}
              >
                <KindIcon aria-hidden="true" className="size-3.5" />
              </span>
              {item.logoUrl && (
                <ApiLogo name={item.subject} logoUrl={item.logoUrl} className="size-5 rounded-[5px]" />
              )}
              <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                {kind.verb && `${kind.verb} `}
                <span className="font-medium text-foreground group-hover:underline">{item.subject}</span>
                {item.kind === "stack" && item.context && (
                  <>
                    {" "}
                    to <span className="text-foreground">{item.context}</span>
                  </>
                )}
                {kind.suffix}
              </p>
              <time
                dateTime={item.at}
                className="shrink-0 text-xs text-muted-foreground tabular-nums"
              >
                {relativeTime(item.at, now)}
              </time>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
