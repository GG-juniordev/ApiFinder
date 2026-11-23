"use client"

import { useEffect, useRef, type ReactNode } from "react"

import { cn } from "@/lib/utils"

type RevealProps = {
  children: ReactNode
  className?: string
  /** Delay in milliseconds before the reveal transition starts. */
  delay?: number
}

/**
 * Fades and slides its children up the first time they scroll into view.
 *
 * Server-rendered output is fully visible; the hidden state is only applied
 * after hydration, so content never disappears without JavaScript. Users who
 * prefer reduced motion skip the effect entirely.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return
    }

    node.dataset.state = "hidden"

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          node.dataset.state = "visible"
          observer.disconnect()
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.15 }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        "data-[state=hidden]:translate-y-6 data-[state=hidden]:opacity-0",
        "data-[state=visible]:transition-[opacity,translate] data-[state=visible]:duration-700 data-[state=visible]:ease-out",
        className
      )}
    >
      {children}
    </div>
  )
}
