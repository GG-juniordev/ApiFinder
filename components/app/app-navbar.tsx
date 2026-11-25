"use client"

import { useState } from "react"
import Link from "next/link"
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react"
import { Crown, Search, WandSparkles } from "lucide-react"

import Icon from "@/components/ui/Icon"
import { useAppChrome } from "@/components/app/app-chrome"
import { prefetchSearchIndex } from "@/components/app/command-palette"
import { ProfileMenu } from "@/components/app/profile-menu"
import { SavedMenu } from "@/components/app/saved-menu"
import { useModifierKey } from "@/hooks/use-modifier-key"
import type { CurrentUser } from "@/lib/auth/dal"
import { cn } from "@/lib/utils"

/** Pixels of scroll before the navbar is allowed to hide. */
const HIDE_AFTER = 80
/** Ignore tiny scroll jitters (trackpads) below this delta. */
const SCROLL_DELTA = 6

export function AppNavbar({
  user,
  apiCount,
}: {
  user: CurrentUser
  apiCount: number
}) {
  const { navHidden, setNavHidden, searchOpen, openSearch } = useAppChrome()
  const [scrolled, setScrolled] = useState(false)
  const { scrollY } = useScroll()
  const reduceMotion = useReducedMotion()
  const mod = useModifierKey()

  useMotionValueEvent(scrollY, "change", (latest) => {
    const delta = latest - (scrollY.getPrevious() ?? 0)
    setScrolled(latest > 4)
    if (searchOpen) return
    if (latest < HIDE_AFTER) setNavHidden(false)
    else if (delta > SCROLL_DELTA) setNavHidden(true)
    else if (delta < -SCROLL_DELTA) setNavHidden(false)
  })

  return (
    <motion.header
      initial={false}
      animate={{ y: navHidden ? "-100%" : "0%" }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 500, damping: 42, mass: 0.7 }
      }
      // Keyboard users must never tab into a hidden bar.
      onFocusCapture={() => setNavHidden(false)}
      className={cn(
        "fixed inset-x-0 top-0 z-50 h-16 border-b backdrop-blur-xl backdrop-saturate-150 transition-[background-color,border-color,box-shadow] duration-300",
        scrolled
          ? "border-border bg-background/80 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.25)]"
          : "border-transparent bg-background/60"
      )}
    >
      <nav
        aria-label="App"
        className="mx-auto flex h-full max-w-[96rem] items-center gap-3 px-4 sm:gap-4 sm:px-6"
      >
        {/* Brand */}
        <Link
          href="/explore"
          aria-label="API Finder — Explore"
          className="group flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <Icon
            eager
            className="size-8 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-rotate-6"
          />
          <span className="hidden font-display text-[15px] font-semibold tracking-tight lg:inline">
            API Finder
          </span>
        </Link>

        {/* Search trigger (opens the ⌘K palette) */}
        <button
          type="button"
          onClick={openSearch}
          onPointerEnter={prefetchSearchIndex}
          onFocus={prefetchSearchIndex}
          aria-label="Search APIs"
          aria-keyshortcuts="Meta+K Control+K"
          className="group mx-auto flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-border bg-muted/40 px-3 text-sm text-muted-foreground shadow-xs transition-[background-color,border-color,box-shadow] outline-none hover:border-foreground/20 hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-sky-500 sm:max-w-md lg:max-w-xl"
        >
          <Search
            aria-hidden="true"
            className="size-4 shrink-0 transition-colors group-hover:text-sky-500"
          />
          <span className="truncate">
            <span className="sm:hidden">Search APIs…</span>
            <span className="hidden sm:inline">
              Search {apiCount}+ APIs, endpoints, languages…
            </span>
          </span>
          <kbd className="ml-auto hidden shrink-0 items-center gap-0.5 rounded-md border border-border bg-background px-1.5 py-0.5 font-display text-[11px] text-muted-foreground sm:inline-flex">
            {mod}
            <span>K</span>
          </kbd>
        </button>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/pricing"
            className="hidden h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold text-foreground transition-colors outline-none hover:border-sky-500/50 hover:bg-sky-500/5 focus-visible:ring-2 focus-visible:ring-sky-500 md:inline-flex"
          >
            <Crown aria-hidden="true" className="size-3.5 text-sky-500" />
            Upgrade to Pro
          </Link>

          {/* Quick access to favorites (also in the profile menu). */}
          <SavedMenu className="hidden sm:flex" />

          <Link
            href="/ai"
            className="flex h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-3 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[background-color,translate] outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:translate-y-px"
          >
            <WandSparkles aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">Create</span>
            <span className="sr-only sm:hidden">Create in AI Workspace</span>
          </Link>

          <ProfileMenu user={user} />
        </div>
      </nav>
    </motion.header>
  )
}
