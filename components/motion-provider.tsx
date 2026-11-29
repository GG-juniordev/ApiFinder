"use client"

import type { ReactNode } from "react"
import { MotionConfig } from "motion/react"

/**
 * Respect the OS "reduce motion" setting everywhere: Motion then skips
 * transform and layout animations (opacity still fades) for those users.
 *
 * Components should rely on this instead of branching their *initial*
 * render on `useReducedMotion()`: that hook is unknown on the server, so a
 * branch renders different markup on the client and breaks hydration.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
