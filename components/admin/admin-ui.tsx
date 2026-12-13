"use client"

import { useEffect, useState, type ReactNode } from "react"
import { toast } from "sonner"

import type { SubmissionStatus } from "@/lib/account/types"
import { cn } from "@/lib/utils"

/** Shared bits for the admin console: inputs, fields, switch, badges. */

export const inputClass =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-500/25 aria-invalid:border-destructive"

export const buttonClass = {
  primary:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3.5 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[background-color,translate] outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60 motion-safe:active:translate-y-px",
  secondary:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-60",
  ghost:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-60",
  danger:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-destructive px-3.5 text-sm font-semibold text-white transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60",
  icon:
    "inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50",
} as const

export function Field({
  id,
  label,
  hint,
  error,
  children,
  className,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

/** Accessible on/off switch. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
  tone = "sky",
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  disabled?: boolean
  tone?: "sky" | "amber"
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
        checked ? (tone === "amber" ? "bg-amber-500" : "bg-sky-500") : "bg-muted-foreground/30"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block size-4 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none",
          checked ? "translate-x-4.5" : "translate-x-0.5"
        )}
      />
    </button>
  )
}

const STATUS_STYLE: Record<SubmissionStatus, string> = {
  pending: "bg-amber-500/10 text-amber-700 ring-amber-500/30 dark:text-amber-300",
  approved: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300",
  rejected: "bg-muted text-muted-foreground ring-border",
}

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-md px-1.5 text-[11px] font-semibold capitalize ring-1 ring-inset",
        STATUS_STYLE[status]
      )}
    >
      {status}
    </span>
  )
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" })
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
]

/** The current time, read once on mount and refreshed every minute. */
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}

/** "3 hr. ago" style time; the exact timestamp in the title. */
export function RelativeTime({ iso, className }: { iso: string; className?: string }) {
  const now = useNow()
  const date = new Date(iso)
  const seconds = Math.round((date.getTime() - now) / 1000)
  const [unit, size] = UNITS.find(([, s]) => Math.abs(seconds) >= s) ?? ["second", 1]
  const label = unit === "second" ? "just now" : rtf.format(Math.round(seconds / size), unit)
  return (
    <time dateTime={iso} title={date.toLocaleString()} suppressHydrationWarning className={className}>
      {label}
    </time>
  )
}

/**
 * Toast after approving/rejecting a submission: says whether the submitter's
 * notification email went out (the review itself succeeded either way).
 */
export function reviewToast(
  outcome: "approved" | "rejected",
  { emailSent, slug }: { emailSent: boolean; slug?: string }
) {
  const done = outcome === "approved" ? "API approved" : "Submission rejected"
  const description = slug ? `Published /api/${slug}` : undefined
  if (emailSent) {
    toast.success(`${done} — ${outcome === "approved" ? "confirmation" : "notification"} email sent`, {
      description,
    })
  } else {
    toast.warning(`${done}, but the notification email could not be sent`, {
      description: description ?? "The submitter still sees the result in their notifications.",
    })
  }
}
