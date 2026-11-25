"use client"

import { useMemo, useState, useSyncExternalStore } from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"

/**
 * Chat messages you sent per day over the last 14 days: a single-series column chart.
 *
 * Days are local calendar days, so the grouping happens in the browser (the
 * server doesn't know the timezone); until hydration the chart shows a
 * placeholder. Bars use sky-600, which passes the lightness/contrast checks on
 * both the light and dark card surfaces; values stay in text ink. Hover or
 * focus a day for its exact count; a table view is provided for screen
 * readers.
 */

const DAYS = 14
const noSubscribe = () => () => {}

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

const dayLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" })
const longLabel = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" })

export function ActivityChart({
  events,
  compact = false,
}: {
  events: string[]
  /** Shorter plot and headline, for tight layouts. */
  compact?: boolean
}) {
  const plotHeight = compact ? "h-16" : "h-28"
  const today = useSyncExternalStore(noSubscribe, startOfToday, () => null)
  const [active, setActive] = useState<number | null>(null)

  const days = useMemo(() => {
    if (today === null) return null
    const counts = new Map<string, number>()
    for (const iso of events) {
      const key = new Date(iso).toDateString()
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return Array.from({ length: DAYS }, (_, i) => {
      const date = new Date(today)
      date.setDate(date.getDate() - (DAYS - 1 - i))
      return { date, count: counts.get(date.toDateString()) ?? 0 }
    })
  }, [events, today])

  if (!days) {
    return (
      <div aria-hidden="true">
        <div className="h-8 w-28 rounded-md bg-muted/70" />
        <div className={cn("mt-4 flex items-end gap-1 border-b", plotHeight)}>
          {Array.from({ length: DAYS }, (_, i) => (
            <div key={i} className="flex flex-1 justify-center">
              <div className="w-full max-w-6 rounded-t-[4px] bg-muted/70" style={{ height: `${20 + ((i * 37) % 60)}%` }} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  const total = days.reduce((sum, d) => sum + d.count, 0)
  const max = Math.max(...days.map((d) => d.count))

  // Nothing to plot: a compact note instead of an empty axis.
  if (total === 0) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex h-8 items-end gap-0.5" aria-hidden="true">
          {[3, 5, 2, 6, 4].map((h, i) => (
            <span key={i} className="w-1.5 rounded-t-[2px] bg-muted" style={{ height: `${h * 5}px` }} />
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          No messages in the last 14 days.{" "}
          <Link href="/ai" className="font-medium text-foreground hover:underline">
            Open the AI Workspace
          </Link>
        </p>
      </div>
    )
  }
  const peak = days.reduce((best, d) => (d.count > best.count ? d : best), days[0])
  const shown = active !== null ? days[active] : null

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p
          className={cn(
            "font-display font-semibold tracking-tight tabular-nums",
            compact ? "text-2xl" : "text-3xl"
          )}
        >
          {total}
          <span className="ml-1.5 text-sm font-normal text-muted-foreground">
            message{total === 1 ? "" : "s"}
          </span>
        </p>
        <p className="text-right text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {shown
            ? `${longLabel.format(shown.date)} · ${shown.count} message${shown.count === 1 ? "" : "s"}`
            : max > 0
              ? `Peak ${max} on ${longLabel.format(peak.date)}`
              : "No AI messages yet"}
        </p>
      </div>

      {/* Columns */}
      <div className={cn("relative mt-4", plotHeight)} onMouseLeave={() => setActive(null)}>
        {max > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border"
          >
            <span className="absolute -top-2 right-0 bg-card pl-1.5 text-[10px] leading-none text-muted-foreground tabular-nums">
              {max}
            </span>
          </div>
        )}
        <div className="flex h-full items-end gap-1 border-b border-border" aria-hidden="true">
          {days.map((day, i) => {
            const height = max > 0 ? (day.count / max) * 100 : 0
            const isActive = active === i
            return (
              <div
                key={day.date.toISOString()}
                className="flex h-full flex-1 items-end justify-center"
              >
                {day.count > 0 && (
                  <div
                    className={cn(
                      "w-full max-w-6 rounded-t-[4px] bg-sky-600 transition-[opacity,height] duration-500 ease-out motion-reduce:transition-none",
                      active !== null && !isActive && "opacity-40"
                    )}
                    style={{ height: `${Math.max(height, 4)}%` }}
                  />
                )}
              </div>
            )
          })}
        </div>

        {/* Keyboard access: one focusable stop per day, same targets. */}
        <div className="absolute inset-0 flex gap-1">
          {days.map((day, i) => (
            <button
              key={day.date.toISOString()}
              type="button"
              tabIndex={0}
              aria-label={`${longLabel.format(day.date)}: ${day.count} AI message${day.count === 1 ? "" : "s"}`}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onMouseEnter={() => setActive(i)}
              className="h-full flex-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          ))}
        </div>
      </div>

      {/* Axis labels: first day, mid-point, today */}
      <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground tabular-nums" aria-hidden="true">
        <span>{dayLabel.format(days[0].date)}</span>
        <span>{dayLabel.format(days[7].date)}</span>
        <span>Today</span>
      </div>

      <table className="sr-only">
        <caption>AI messages per day, last {DAYS} days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Messages</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date.toISOString()}>
              <td>{longLabel.format(day.date)}</td>
              <td>{day.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
