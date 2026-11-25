import { Crown } from "lucide-react"

import type { PlanId } from "@/lib/pricing"
import { cn } from "@/lib/utils"

export const PLAN_LABELS: Record<PlanId, string> = {
  explorer: "Free",
  pro: "Pro",
  team: "Team",
}

/** Small plan badge: neutral for Free, sky for paid plans. */
export function PlanPill({ plan, className }: { plan: PlanId; className?: string }) {
  const paid = plan !== "explorer"
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full px-2 font-display text-[10px] font-semibold tracking-wide uppercase ring-1 ring-inset",
        paid
          ? "bg-sky-500/10 text-sky-700 ring-sky-500/30 dark:text-sky-300"
          : "bg-muted text-muted-foreground ring-border",
        className
      )}
    >
      {paid && <Crown aria-hidden="true" className="size-3" />}
      {PLAN_LABELS[plan]} plan
    </span>
  )
}

/** Thin progress bar (sky; turns amber when nearly full). */
export function ProgressBar({
  value,
  max,
  label,
}: {
  value: number
  max: number
  label: string
}) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className="h-1 overflow-hidden rounded-full bg-muted"
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-700 ease-out",
          pct >= 100 ? "bg-amber-500" : "bg-sky-500"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" })

/** "3 hours ago" / "in 2 hours": timezone-independent, safe to render on the server. */
export function relativeTime(iso: string, now = Date.now()) {
  const diff = (new Date(iso).getTime() - now) / 1000
  const abs = Math.abs(diff)
  if (abs < 60) return relative.format(Math.round(diff), "second")
  if (abs < 3600) return relative.format(Math.round(diff / 60), "minute")
  if (abs < 86400) return relative.format(Math.round(diff / 3600), "hour")
  if (abs < 86400 * 30) return relative.format(Math.round(diff / 86400), "day")
  if (abs < 86400 * 365) return relative.format(Math.round(diff / (86400 * 30)), "month")
  return relative.format(Math.round(diff / (86400 * 365)), "year")
}
