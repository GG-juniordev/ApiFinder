"use client"

import { useState, type ReactNode } from "react"
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react"

import { useOptionalAppChrome } from "@/components/app/app-chrome"
import { cn } from "@/lib/utils"

/** Always shown near the top of the page. */
const HIDE_AFTER = 80
/** Ignore scroll jitter smaller than this (px per event). */
const SCROLL_DELTA = 6

/**
 * Sticky marketing header that slides away while scrolling down and comes
 * back on scroll up, like the app navbar. On the public catalog it shares
 * its state through the app chrome context, so sticky UI (the /explore
 * filter bar) moves up with it; elsewhere it keeps its own state.
 */
export function MarketingHeader({ children }: { children: ReactNode }) {
  const chrome = useOptionalAppChrome()
  const [localHidden, setLocalHidden] = useState(false)
  const hidden = chrome ? chrome.navHidden : localHidden
  const setHidden = chrome ? chrome.setNavHidden : setLocalHidden
  const [scrolled, setScrolled] = useState(false)
  const { scrollY } = useScroll()
  const reduceMotion = useReducedMotion()

  useMotionValueEvent(scrollY, "change", (latest) => {
    const delta = latest - (scrollY.getPrevious() ?? 0)
    setScrolled(latest > 4)
    if (latest < HIDE_AFTER) setHidden(false)
    else if (delta > SCROLL_DELTA) setHidden(true)
    else if (delta < -SCROLL_DELTA) setHidden(false)
  })

  return (
    <motion.header
      initial={false}
      animate={{ y: hidden ? "-100%" : "0%" }}
      transition={
        reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 42, mass: 0.7 }
      }
      // Keyboard users must never tab into a hidden bar.
      onFocusCapture={() => setHidden(false)}
      className={cn(
        "sticky top-0 z-50 border-b transition-[background-color,border-color] duration-200 md:backdrop-blur-md",
        scrolled
          ? "border-slate-200/80 bg-white/95 md:bg-white/90 dark:bg-background/95 md:dark:bg-background/90"
          : "border-slate-200/60 bg-white/95 md:bg-white/75 dark:bg-background/95 md:dark:bg-background/75"
      )}
    >
      {children}
    </motion.header>
  )
}
