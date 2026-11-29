"use client"

import type { ReactNode } from "react"
import { motion } from "motion/react"

/** Shared scroll-reveal settings: fire once, when 20% is visible. */
export const REVEAL_VIEWPORT = { once: true, amount: 0.2 } as const
export const EASE_OUT = [0.22, 1, 0.36, 1] as const

type RevealProps = {
  children: ReactNode
  className?: string
  /** Delay in milliseconds before the reveal starts. */
  delay?: number
}

/**
 * Quiet one-time fade as a section enters the viewport (opacity plus a
 * small 8px rise). Use once per section, not per card. Reduced motion is
 * handled globally (MotionProvider): those users get the fade without the
 * movement, and server and client render identical markup.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      // "some": tall sections (the feature grid on phones) reveal as soon as
      // they start entering, instead of waiting for 20% of their height.
      viewport={{ once: true, amount: "some", margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.6, delay: delay / 1000, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
