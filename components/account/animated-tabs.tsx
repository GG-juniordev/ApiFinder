"use client"

import { useId, type ReactNode } from "react"
import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

export type TabItem<T extends string> = {
  value: T
  label: ReactNode
  /** Small trailing count. */
  count?: number
}

/**
 * Underlined tab bar with a sliding indicator (spring; instant with reduced
 * motion). Purely a selector: render the panel yourself.
 */
export function AnimatedTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  className?: string
}) {
  const id = useId()
  const reduceMotion = useReducedMotion()

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "scrollbar-none flex items-center gap-1 overflow-x-auto border-b border-border",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "relative flex h-10 shrink-0 items-center gap-1.5 rounded-t-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-px text-[11px] tabular-nums",
                  active ? "bg-sky-500/15 text-sky-700 dark:text-sky-300" : "bg-muted"
                )}
              >
                {item.count}
              </span>
            )}
            {active && (
              <motion.span
                layoutId={`${id}-indicator`}
                aria-hidden="true"
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-sky-500"
                transition={
                  reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }
                }
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
