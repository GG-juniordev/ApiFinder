"use client"

import { useEffect, useId, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Cookie, X } from "lucide-react"

import {
  onOpenCookiePreferences,
  openCookiePreferences,
  saveConsent,
  useConsent,
} from "@/lib/consent"
import { cn } from "@/lib/utils"

const button =
  "inline-flex h-9 flex-1 items-center justify-center rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
const secondary = cn(
  button,
  "border border-border bg-background text-foreground hover:bg-muted"
)

/**
 * GDPR cookie consent: floating card (bottom-left on desktop, inset bottom
 * sheet on mobile). Shown until the visitor chooses, and again whenever
 * `openCookiePreferences()` is called. Uses theme tokens, so it follows the
 * surrounding surface (dark marketing, themed app).
 */
export function CookieBanner() {
  const consent = useConsent()
  const reduceMotion = useReducedMotion()
  const [reopened, setReopened] = useState(false)
  const [showPrefs, setShowPrefs] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const titleId = useId()
  const switchId = useId()

  useEffect(
    () =>
      onOpenCookiePreferences(() => {
        setAnalytics(consent?.analytics ?? false)
        setShowPrefs(true)
        setReopened(true)
      }),
    [consent]
  )

  // `undefined` = not hydrated yet: render nothing so SSR output matches.
  const visible = consent !== undefined && (consent === null || reopened)

  function choose(choice: { analytics: boolean }) {
    saveConsent(choice)
    setReopened(false)
    setShowPrefs(false)
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.section
          key="cookie-banner"
          role="region"
          aria-labelledby={titleId}
          initial={
            reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={
            reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }
          }
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-3 bottom-3 z-60 rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08),0_24px_48px_-16px_rgb(0_0_0/0.45)] sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[23rem] sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-sky-500"
            >
              <Cookie className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-sm font-semibold">
                We value your privacy
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                Essential cookies keep you signed in, and cookieless Vercel
                Web Analytics counts page views in aggregate. With your
                consent, we&apos;d also use Google Analytics cookies to learn
                how API Finder is used. Read our{" "}
                <Link
                  href="/privacy#cookies"
                  className="font-medium text-foreground underline underline-offset-2 hover:text-sky-500"
                >
                  Cookie Policy
                </Link>{" "}
                and{" "}
                <Link
                  href="/terms"
                  className="font-medium text-foreground underline underline-offset-2 hover:text-sky-500"
                >
                  Terms
                </Link>
                .
              </p>
            </div>
            {reopened && (
              <button
                type="button"
                onClick={() => {
                  setReopened(false)
                  setShowPrefs(false)
                }}
                aria-label="Close cookie preferences"
                className="-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
          </div>

          {/* Preferences */}
          <AnimatePresence initial={false}>
            {showPrefs && (
              <motion.div
                key="prefs"
                initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-4 divide-y divide-border rounded-xl border border-border">
                  <div className="flex items-center justify-between gap-4 px-3.5 py-3">
                    <div>
                      <p className="text-sm font-medium">Essential</p>
                      <p className="text-xs text-muted-foreground">
                        Sign-in session (Supabase Auth), security and
                        remembering this choice.
                      </p>
                    </div>
                    <span className="font-display text-[11px] font-medium whitespace-nowrap text-muted-foreground">
                      Required
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 px-3.5 py-3">
                    <div>
                      <p className="text-sm font-medium">Cookieless stats</p>
                      <p className="text-xs text-muted-foreground">
                        Vercel Web Analytics: aggregated page views and
                        performance. No cookies, no cross-site tracking.
                      </p>
                    </div>
                    <span className="font-display text-[11px] font-medium whitespace-nowrap text-muted-foreground">
                      No cookies
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 px-3.5 py-3">
                    <div>
                      <label htmlFor={switchId} className="text-sm font-medium">
                        Analytics
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Google Analytics 4 (<code className="font-display">_ga</code>,{" "}
                        <code className="font-display">_ga_*</code>). Off until
                        you opt in; turning it off deletes these cookies.
                      </p>
                    </div>
                    <button
                      id={switchId}
                      type="button"
                      role="switch"
                      aria-checked={analytics}
                      onClick={() => setAnalytics((on) => !on)}
                      className={cn(
                        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-popover",
                        analytics ? "bg-sky-500" : "bg-muted-foreground/30"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-block size-4 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none",
                          analytics ? "translate-x-[18px]" : "translate-x-0.5"
                        )}
                      />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Actions: rejecting is exactly as easy as accepting. */}
          <div className="mt-4 flex flex-col gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                className={secondary}
                onClick={() => choose({ analytics: false })}
              >
                Essential only
              </button>
              {/* Same style as "Essential only": equal prominence (EDPB). */}
              <button
                type="button"
                className={secondary}
                onClick={() => choose({ analytics: true })}
              >
                Accept all
              </button>
            </div>
            {showPrefs ? (
              <button
                type="button"
                className={secondary}
                onClick={() => choose({ analytics })}
              >
                Save preferences
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAnalytics(false)
                  setShowPrefs(true)
                }}
                className="h-8 rounded-md text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                Preferences
              </button>
            )}
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}

/** Footer link that reopens the banner on its preferences view. */
export function CookiePreferencesButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openCookiePreferences} className={className}>
      Cookie preferences
    </button>
  )
}
