"use client"

import { useState } from "react"
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react"
import { ArrowUp } from "lucide-react"

/** Show the button once the user is this far down the page. */
const SHOW_AFTER = 1000

/**
 * Floating "back to top" button for long lists. After scrolling, focus moves
 * to `focusTargetId` (e.g. the page heading) so keyboard and screen reader
 * users land at the top too.
 */
export function BackToTop({ focusTargetId }: { focusTargetId?: string }) {
  const [visible, setVisible] = useState(false)
  const { scrollY } = useScroll()
  const reduceMotion = useReducedMotion()

  useMotionValueEvent(scrollY, "change", (y) => setVisible(y > SHOW_AFTER))

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })
    if (focusTargetId) {
      document.getElementById(focusTargetId)?.focus({ preventScroll: true })
    }
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          title="Back to top"
          initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.9 }}
          transition={{ type: "spring", stiffness: 500, damping: 34 }}
          className="fixed right-5 bottom-5 z-40 flex size-12 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-[0_8px_24px_-10px_rgb(0_0_0/0.35)] backdrop-blur-md transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:right-8 sm:bottom-8"
        >
          <ArrowUp aria-hidden="true" className="size-5" />
        </motion.button>
      )}
    </AnimatePresence>
  )
}
