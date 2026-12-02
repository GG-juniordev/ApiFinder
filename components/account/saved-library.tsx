"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { BookmarkCheck, BookmarkX, Compass, Search, Sparkles, X } from "lucide-react"
import { toast } from "sonner"

import { relativeTime } from "@/components/account/plan-pill"
import { useAppChrome } from "@/components/app/app-chrome"
import { ActionTooltip } from "@/components/explore/action-tooltip"
import {
  ApiCardView,
  cardActionClasses,
  cardActionSavedClasses,
} from "@/components/explore/api-card"
import { GetKeyAction } from "@/components/explore/get-key-action"
import { ScrollRow } from "@/components/ui/scroll-row"
import type { SavedApi } from "@/lib/account/queries"
import { PRICING, type Category, type Pricing } from "@/lib/apis/constants"
import { setApiSaved } from "@/lib/apis/actions"
import { cn } from "@/lib/utils"

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-sky-500"

function FilterPill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  count?: number
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium ring-1 transition-colors ring-inset",
        focusRing,
        active
          ? "bg-foreground text-background ring-foreground"
          : "bg-background text-muted-foreground ring-border hover:text-foreground hover:ring-foreground/25"
      )}
    >
      {children}
      {count !== undefined && (
        <span className={cn("tabular-nums", active ? "opacity-70" : "opacity-60")}>{count}</span>
      )}
    </button>
  )
}

/**
 * The user's saved APIs: instant search, category / pricing filters and
 * optimistic "Remove from Saved" with an Undo toast.
 */
export function SavedLibrary({ initial }: { initial: SavedApi[] }) {
  const { navHidden } = useAppChrome()
  const [items, setItems] = useState(initial)
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<Category | null>(null)
  const [pricing, setPricing] = useState<Pricing | null>(null)
  const reduceMotion = useReducedMotion()

  const categories = useMemo(() => {
    const counts = new Map<Category, number>()
    for (const api of items) counts.set(api.category, (counts.get(api.category) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [items])

  const q = query.trim().toLowerCase()
  const visible = items.filter(
    (api) =>
      (!category || api.category === category) &&
      (!pricing || api.pricing === pricing) &&
      (!q ||
        api.name.toLowerCase().includes(q) ||
        api.tagline.toLowerCase().includes(q) ||
        api.category.toLowerCase().includes(q))
  )
  const filtered = Boolean(q || category || pricing)

  function restore(api: SavedApi, index: number) {
    setItems((list) =>
      list.some((a) => a.id === api.id)
        ? list
        : [...list.slice(0, index), api, ...list.slice(index)]
    )
  }

  async function remove(api: SavedApi) {
    const index = items.findIndex((a) => a.id === api.id)
    setItems((list) => list.filter((a) => a.id !== api.id))

    const result = await setApiSaved(api.id, false)
    if (!result.ok) {
      restore(api, index)
      toast.error(result.error)
      return
    }
    toast(`Removed ${api.name} from Saved`, {
      // Long enough to reach Undo (the default 4s is tight).
      duration: 8000,
      action: {
        label: "Undo",
        onClick: async () => {
          restore(api, index)
          const undo = await setApiSaved(api.id, true)
          if (!undo.ok) {
            setItems((list) => list.filter((a) => a.id !== api.id))
            toast.error(undo.error)
          }
        },
      },
    })
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-20 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl border bg-card text-muted-foreground shadow-sm">
          <BookmarkCheck aria-hidden="true" className="size-5" />
        </span>
        <h2 className="mt-4 text-base font-semibold tracking-tight">No saved APIs yet</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Bookmark APIs while you browse the catalog. They&apos;ll collect here for quick access
          and AI integration help.
        </p>
        <Link
          href="/explore"
          className={cn(
            "mt-6 inline-flex h-9 items-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] hover:bg-sky-400",
            focusRing
          )}
        >
          <Compass aria-hidden="true" className="size-4" />
          Browse the catalog
        </Link>
      </div>
    )
  }

  return (
    <div>
      {/* Toolbar */}
      {/* Follows the hide-on-scroll navbar (as on Explore) so no gap opens above it. */}
      <div
        className={cn(
          "sticky z-40 -mx-4 mb-6 space-y-3 border-b border-border/70 bg-background px-4 py-3 transition-[top] duration-300 ease-out motion-reduce:transition-none sm:-mx-6 sm:px-6 md:bg-background/90 md:backdrop-blur-md",
          navHidden ? "top-0" : "top-16"
        )}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <label htmlFor="saved-search" className="sr-only">
              Search saved APIs
            </label>
            <input
              id="saved-search"
              type="text"
              role="searchbox"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQuery("")}
              placeholder="Search your library"
              autoComplete="off"
              className="h-9 w-full rounded-lg border bg-background pr-8 pl-9 text-sm placeholder:text-muted-foreground focus-visible:border-sky-500/50 focus-visible:ring-2 focus-visible:ring-sky-500/20 focus-visible:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className={cn(
                  "absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground",
                  focusRing
                )}
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            )}
          </div>

          <div role="group" aria-label="Pricing" className="flex items-center gap-1.5">
            <FilterPill active={!pricing} onClick={() => setPricing(null)}>
              Any price
            </FilterPill>
            {PRICING.map((p) => (
              <FilterPill key={p} active={pricing === p} onClick={() => setPricing(pricing === p ? null : p)}>
                {p}
              </FilterPill>
            ))}
          </div>

          <p
            role="status"
            aria-live="polite"
            className="text-xs text-muted-foreground tabular-nums sm:ml-auto"
          >
            {filtered
              ? `${visible.length} of ${items.length} saved APIs`
              : `${items.length} saved API${items.length === 1 ? "" : "s"}`}
          </p>
        </div>

        {categories.length > 1 && (
          <ScrollRow label="Category" className="items-center gap-1.5 px-1 py-1">
            <FilterPill active={!category} onClick={() => setCategory(null)}>
              All categories
            </FilterPill>
            {categories.map(([name, count]) => (
              <FilterPill
                key={name}
                active={category === name}
                count={count}
                onClick={() => setCategory(category === name ? null : name)}
              >
                {name}
              </FilterPill>
            ))}
          </ScrollRow>
        )}
      </div>

      {/* Grid */}
      {visible.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <p className="text-sm font-medium">No saved APIs match these filters</p>
          <button
            type="button"
            onClick={() => {
              setQuery("")
              setCategory(null)
              setPricing(null)
            }}
            className={cn("mt-3 text-sm font-medium text-sky-700 hover:underline dark:text-sky-300", focusRing)}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((api, index) => (
              <motion.li
                key={api.id}
                layout={!reduceMotion}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
              >
                <ApiCardView
                  api={api}
                  index={index}
                  actions={
                    <>
                      <ActionTooltip label="Remove from Saved">
                        <button
                          type="button"
                          onClick={() => void remove(api)}
                          aria-label={`Remove ${api.name} from Saved`}
                          className={cn(cardActionClasses, cardActionSavedClasses, "group/remove")}
                        >
                          <BookmarkCheck aria-hidden="true" className="group-hover/remove:hidden" />
                          <BookmarkX aria-hidden="true" className="hidden group-hover/remove:block" />
                        </button>
                      </ActionTooltip>
                      <ActionTooltip label="Ask AI about this API">
                        <Link
                          href={`/ai?api=${encodeURIComponent(api.slug)}`}
                          aria-label={`Ask AI about ${api.name}`}
                          className={cn(cardActionClasses, "hover:text-sky-600 dark:hover:text-sky-300")}
                        >
                          <Sparkles aria-hidden="true" />
                        </Link>
                      </ActionTooltip>
                      <GetKeyAction
                        name={api.name}
                        authType={api.authType}
                        url={api.apiKeyUrl}
                        className={cardActionClasses}
                      />
                    </>
                  }
                  meta={
                    <span
                      className="tabular-nums"
                      suppressHydrationWarning
                    >
                      Saved {relativeTime(api.savedAt)}
                    </span>
                  }
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}
