"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ArrowRight, Sparkles, X } from "lucide-react"

import { useAppChrome } from "@/components/app/app-chrome"
import { useModifierKey } from "@/hooks/use-modifier-key"
import { WELCOME_COOKIE, type WelcomeKind } from "@/lib/auth/welcome"

/**
 * Compact, dismissible greeting shown once after signing in. The one-shot
 * cookie is cleared as soon as it renders, so a refresh won't show it again.
 */
export function WelcomeBanner({
  name,
  kind,
}: {
  name: string | null
  kind: WelcomeKind
}) {
  const [open, setOpen] = useState(true)
  const { openSearch } = useAppChrome()
  const reduceMotion = useReducedMotion()
  const mod = useModifierKey()

  useEffect(() => {
    document.cookie = `${WELCOME_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`
  }, [])

  const firstName = name?.split(" ")[0]
  const greeting =
    kind === "new"
      ? `Welcome to API Finder${firstName ? `, ${firstName}` : ""}.`
      : `Welcome back${firstName ? `, ${firstName}` : ""}.`

  return (
    <AnimatePresence initial={!reduceMotion}>
      {open && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -8, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -8, height: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
          className="overflow-hidden"
        >
          <div className="pt-6">
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
              <div className="relative flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5">
                <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 ring-1 ring-sky-500/25 dark:text-sky-300">
                  <Sparkles aria-hidden="true" className="size-4.5" />
                </span>
                <div className="relative min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {greeting}{" "}
                    <span className="text-sky-600 dark:text-sky-400">
                      Ready to build?
                    </span>
                  </p>
                  <p className="hidden truncate text-xs text-muted-foreground sm:block">
                    Search any API with{" "}
                    <button
                      type="button"
                      onClick={openSearch}
                      className="rounded border border-border px-1 font-display text-[10px] text-foreground hover:border-sky-500/50"
                    >
                      {mod}K
                    </button>
                    , or let the AI Workspace write your integration code.
                  </p>
                </div>
                <Link
                  href="/ai"
                  className="relative hidden h-8 shrink-0 items-center gap-1.5 rounded-lg bg-sky-500 px-3 text-xs font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 sm:flex"
                >
                  Open AI Workspace
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Dismiss welcome message"
                  className="relative flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
