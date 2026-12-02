"use client"

import { useRef, type ReactNode } from "react"
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"

/**
 * Scroll-linked stage for the hero product preview: it starts tilted back in
 * perspective and straightens as its top scrolls toward the upper part of
 * the viewport. Driven directly by scroll position (no spring): that's
 * smooth by itself, and on load the measured position applies immediately
 * instead of animating from the server-rendered value. Transform-only;
 * flat for reduced motion.
 */
export function HeroStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.2"] })
  const rotateX = useTransform(scrollYProgress, [0, 1], [16, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.94, 1])
  const y = useTransform(scrollYProgress, [0, 1], [28, 0])

  if (reduceMotion) return <div ref={ref}>{children}</div>

  // Below `lg` the preview stacks into one tall column, and the tilt swings its
  // lower half toward the viewer, wider than the screen, where it's clipped.
  // So phones and tablets get a flat stage. `transform-none!` (!important)
  // overrides Motion's inline transform in CSS, so server and client render
  // the same and nothing flashes.
  return (
    <div ref={ref} className="lg:perspective-[1600px]">
      <motion.div
        style={{ rotateX, scale, y, transformOrigin: "50% 0%" }}
        className="max-lg:transform-none! lg:will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  )
}
