"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

type Edges = { start: boolean; end: boolean }

/**
 * Horizontally scrolling row (chips, tabs) with a hidden scrollbar. Shows a
 * fade and an arrow button on each side that has more content, so it can be
 * scrolled with a mouse, not only with a trackpad or touch. On mount, the
 * selected item (`aria-pressed` / `aria-selected`) is scrolled into view.
 */
export function ScrollRow({
  children,
  label,
  className,
  fadeClassName = "from-background",
}: {
  children: ReactNode
  /** Accessible name of the group. */
  label: string
  /** Classes for the scrolling element (layout, gap, padding). */
  className?: string
  /** Gradient start color; match the surface behind the row. */
  fadeClassName?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState<Edges>({ start: false, end: false })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const measure = () => {
      const max = el.scrollWidth - el.clientWidth
      const next = { start: el.scrollLeft > 1, end: el.scrollLeft < max - 1 }
      setEdges((prev) =>
        prev.start === next.start && prev.end === next.end ? prev : next
      )
    }

    // Deep links (e.g. ?category=…) can select an item that starts offscreen.
    const selected = el.querySelector<HTMLElement>(
      '[aria-pressed="true"], [aria-selected="true"]'
    )
    if (selected && selected.offsetLeft + selected.offsetWidth > el.clientWidth) {
      el.scrollLeft = selected.offsetLeft - el.clientWidth / 3
    }

    // Fires once on observe, then on every resize (window, fonts, counts).
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    el.addEventListener("scroll", measure, { passive: true })
    return () => {
      resize.disconnect()
      el.removeEventListener("scroll", measure)
    }
  }, [])

  function scroll(direction: 1 | -1) {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollBy({
      left: direction * el.clientWidth * 0.75,
      behavior: reduce ? "auto" : "smooth",
    })
  }

  return (
    <div className="relative">
      <div
        ref={ref}
        role="group"
        aria-label={label}
        className={cn("flex scrollbar-none overflow-x-auto", className)}
      >
        {children}
      </div>
      <EdgeControl
        side="start"
        visible={edges.start}
        fadeClassName={fadeClassName}
        onClick={() => scroll(-1)}
      />
      <EdgeControl
        side="end"
        visible={edges.end}
        fadeClassName={fadeClassName}
        onClick={() => scroll(1)}
      />
    </div>
  )
}

function EdgeControl({
  side,
  visible,
  fadeClassName,
  onClick,
}: {
  side: "start" | "end"
  visible: boolean
  fadeClassName: string
  onClick: () => void
}) {
  const Chevron = side === "start" ? ChevronLeft : ChevronRight
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-y-0 flex w-16 items-center transition-opacity duration-150 motion-reduce:transition-none",
        side === "start"
          ? "left-0 justify-start bg-linear-to-r"
          : "right-0 justify-end bg-linear-to-l",
        fadeClassName,
        "via-60% to-transparent",
        visible ? "opacity-100" : "opacity-0"
      )}
    >
      {/* Mouse affordance only: keyboard users Tab through the items, and
          the browser scrolls each focused item into view. */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClick}
        className={cn(
          "flex size-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm transition-colors hover:bg-muted hover:text-foreground",
          visible ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <Chevron className="size-4" />
      </button>
    </div>
  )
}
