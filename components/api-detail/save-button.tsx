"use client"

import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Bookmark, BookmarkCheck } from "lucide-react"

import { useSaveApi } from "@/hooks/use-save-api"
import { hidesSaveCount } from "@/lib/apis/freshness"
import { cn } from "@/lib/utils"

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
})

/** Six sparks around the icon, evenly spaced, starting at the top. */
const SPARKS = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2 - Math.PI / 2
  return { x: Math.cos(angle) * 15, y: Math.sin(angle) * 15 }
})

const spring = {
  type: "spring",
  stiffness: 520,
  damping: 22,
  mass: 0.7,
} as const

/**
 * Save toggle with the live save count (optimistic), animated. A new API
 * with only a few saves shows "Save" / "Saved" instead of the count.
 */
export function SaveButton({
  apiId,
  apiName,
  initiallySaved,
  initialSaves,
  isNew = false,
}: {
  apiId: string
  apiName: string
  initiallySaved: boolean
  initialSaves: number
  /** Added within NEW_API_DAYS (decided on the server). */
  isNew?: boolean
}) {
  const reduceMotion = useReducedMotion()
  const { saved, saves, error, pending, toggleSave } = useSaveApi({
    apiId,
    initiallySaved,
    initialSaves,
  })
  // Bumped on each click that saves; keys the burst so it replays every time
  // (and never on page load or when a failed save rolls back).
  const [burst, setBurst] = useState(0)
  // Saving adds one and unsaving (or a rollback) removes one, so the
  // current state tells which way the count moved.
  const direction = saved ? 1 : -1
  const count = compact.format(saves)
  const hideCount = hidesSaveCount(isNew, saves)

  return (
    <div className="relative flex">
      <motion.button
        type="button"
        onClick={() => {
          if (!saved) setBurst((n) => n + 1)
          toggleSave()
        }}
        disabled={pending}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${apiName} from saved` : `Save ${apiName}`}
        whileTap={reduceMotion ? undefined : { scale: 0.95 }}
        transition={spring}
        className={cn(
          "inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border pr-1.5 pl-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-wait",
          saved
            ? "border-sky-500/40 bg-sky-500/10 text-sky-800 hover:bg-sky-500/15 dark:text-sky-200"
            : "border-border bg-background text-foreground hover:bg-muted"
        )}
      >
        {/* Icon, with the save burst behind it */}
        <span
          aria-hidden="true"
          className="relative grid size-4 place-items-center"
        >
          {!reduceMotion && burst > 0 && saved && (
            <span key={burst} className="pointer-events-none absolute inset-0">
              <motion.span
                className="absolute inset-0 rounded-full border-2 border-sky-500"
                initial={{ scale: 0.4, opacity: 0.7 }}
                animate={{ scale: 2.2, opacity: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
              {SPARKS.map((spark, i) => (
                <motion.span
                  key={i}
                  className="absolute top-1/2 left-1/2 -mt-0.5 -ml-0.5 size-1 rounded-full bg-sky-500"
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{ x: spark.x, y: spark.y, scale: 0.2, opacity: 0 }}
                  transition={{
                    duration: 0.45,
                    ease: [0.2, 0.8, 0.3, 1],
                    delay: 0.04,
                  }}
                />
              ))}
            </span>
          )}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={saved ? "saved" : "unsaved"}
              className="col-start-1 row-start-1 grid place-items-center"
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : saved
                    ? { scale: 0.3, rotate: -20, opacity: 0 }
                    : { scale: 0.6, opacity: 0 }
              }
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { scale: 0.5, opacity: 0 }}
              transition={reduceMotion ? { duration: 0 } : spring}
            >
              {saved ? (
                <BookmarkCheck className="size-4" />
              ) : (
                <Bookmark className="size-4" />
              )}
            </motion.span>
          </AnimatePresence>
        </span>

        {hideCount ? (
          <span className="pr-2">{saved ? "Saved" : "Save"}</span>
        ) : (
          /* Count: rolls up on save, down on unsave */
          <span
            title={`${saves.toLocaleString("en")} saves`}
            className={cn(
              "relative inline-grid overflow-hidden rounded-md px-1.5 py-0.5 font-display text-[11px] tabular-nums transition-colors",
              saved ? "bg-sky-500/15" : "bg-muted text-muted-foreground"
            )}
          >
            <AnimatePresence
              mode="popLayout"
              initial={false}
              custom={direction}
            >
              <motion.span
                key={count}
                custom={direction}
                className="col-start-1 row-start-1"
                variants={{
                  enter: (d: number) =>
                    reduceMotion ? { opacity: 0 } : { y: d * 10, opacity: 0 },
                  center: { y: 0, opacity: 1 },
                  exit: (d: number) =>
                    reduceMotion ? { opacity: 0 } : { y: d * -10, opacity: 0 },
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.22, ease: [0.2, 0.8, 0.3, 1] }
                }
              >
                {count}
              </motion.span>
            </AnimatePresence>
            <span className="sr-only"> saves</span>
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {error && (
          <motion.p
            role="alert"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full right-0 mt-1.5 w-max max-w-64 text-xs text-destructive"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
