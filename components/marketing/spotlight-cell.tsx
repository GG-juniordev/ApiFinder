"use client"

import type { CSSProperties, PointerEvent, ReactNode } from "react"

import { cn } from "@/lib/utils"

function track(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  el.style.setProperty("--spot-x", `${event.clientX - rect.left}px`)
  el.style.setProperty("--spot-y", `${event.clientY - rect.top}px`)
}

/**
 * Bento cell with a soft azure spotlight that follows the mouse: motion that
 * answers the visitor, not ambient decoration. The position lives in CSS
 * variables set straight on the element (no React re-render per move), and
 * only the overlay's opacity animates. Touch input is ignored.
 */
export function SpotlightCell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <article
      onPointerMove={track}
      style={{ "--spot-x": "50%", "--spot-y": "0px" } as CSSProperties}
      className={cn("group/spot relative isolate flex flex-col bg-white dark:bg-card", className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(460px_circle_at_var(--spot-x)_var(--spot-y),rgb(14_165_233/0.08),transparent_65%)] opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100 motion-reduce:hidden"
      />
      {children}
    </article>
  )
}
