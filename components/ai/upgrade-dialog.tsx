"use client"

import Link from "next/link"
import { Check, Clock, Crown, FolderKanban, MessageSquare } from "lucide-react"

import { Modal } from "@/components/ui/modal"
import {
  AI_MODEL_LABELS,
  EXPLORER_DAILY_MESSAGES,
  EXPLORER_PROJECT_LIMIT,
  PLANS,
  PRO_DAILY_MESSAGES,
} from "@/lib/pricing"

export type UpgradeReason = "projects" | "messages"

const PRO_PRICE = PLANS.find((p) => p.id === "pro")!.monthlyPrice

const BENEFITS = [
  "Unlimited project chats",
  `Up to ${PRO_DAILY_MESSAGES} AI messages a day`,
  `Claude ${AI_MODEL_LABELS.paid} for sharper recommendations`,
  "Longer answers and full agent setup prompts",
]

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
})

/**
 * Upgrade to Pro modal shown when a free-plan limit is hit: the 5 saved
 * projects (with a way out: delete an old project) or the daily messages
 * (with when they come back).
 */
export function UpgradeDialog({
  reason,
  onOpenChange,
  resetAt,
  onManageProjects,
}: {
  /** null = closed. */
  reason: UpgradeReason | null
  onOpenChange: (open: boolean) => void
  /** When the next free message comes back (messages reason). */
  resetAt?: string | null
  /** Show the project list so the user can delete one. */
  onManageProjects?: () => void
}) {
  const projects = reason === "projects"
  const reset = resetAt ? new Date(resetAt) : null

  return (
    <Modal
      open={reason !== null}
      onOpenChange={onOpenChange}
      icon={
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-400 to-blue-600 text-white shadow-[0_8px_20px_-8px_rgb(14_165_233/0.8)]">
          <Crown aria-hidden="true" className="size-5" />
        </span>
      }
      title={
        projects
          ? `You've used all ${EXPLORER_PROJECT_LIMIT} free projects`
          : `You've used today's ${EXPLORER_DAILY_MESSAGES} free messages`
      }
      description={
        projects
          ? `The free plan keeps up to ${EXPLORER_PROJECT_LIMIT} saved project chats. Upgrade for unlimited projects, or delete an old one to free up a slot.`
          : `Free messages come back 24 hours after you use them. Upgrade to Pro for up to ${PRO_DAILY_MESSAGES} messages a day.`
      }
      footer={
        <>
          {projects && onManageProjects ? (
            <button
              type="button"
              onClick={() => {
                onOpenChange(false)
                onManageProjects()
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <FolderKanban aria-hidden="true" className="size-4" />
              Delete an old project
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-9 items-center justify-center rounded-lg px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              Maybe later
            </button>
          )}
          <Link
            href="/checkout?plan=pro&billing=monthly"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
          >
            <Crown aria-hidden="true" className="size-4" />
            Upgrade to Pro · ${PRO_PRICE}/mo
          </Link>
        </>
      }
    >
      {!projects && reset && (
        <p className="mb-3 flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-sm">
          <Clock aria-hidden="true" className="size-4 text-sky-500" />
          <span>
            Your next free message is back at{" "}
            <span className="font-medium" suppressHydrationWarning>
              {timeFormat.format(reset)}
            </span>
            .
          </span>
        </p>
      )}
      <div className="rounded-xl border bg-card p-4">
        <p className="flex items-center gap-2 font-display text-xs font-semibold tracking-wide text-sky-700 uppercase dark:text-sky-300">
          {projects ? (
            <FolderKanban aria-hidden="true" className="size-3.5" />
          ) : (
            <MessageSquare aria-hidden="true" className="size-3.5" />
          )}
          Pro Developer
        </p>
        <ul className="mt-3 space-y-2">
          {BENEFITS.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2 text-sm">
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-sky-500/15">
                <Check aria-hidden="true" className="size-3 text-sky-600 dark:text-sky-300" strokeWidth={3} />
              </span>
              {benefit}
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}
