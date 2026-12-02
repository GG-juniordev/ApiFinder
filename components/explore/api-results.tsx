"use client"

import { useCallback, useEffect, useRef, useState, useTransition } from "react"
import { LoaderCircle, RotateCcw } from "lucide-react"

import { ApiCard } from "@/components/explore/api-card"
import { CardSkeleton, GRID_CLASSES } from "@/components/explore/grid-skeleton"
import { loadApiPage } from "@/lib/apis/actions"
import type { Api, ExploreFilters } from "@/lib/apis/types"

/** Start fetching the next page this far before the end of the list. */
const PREFETCH_MARGIN = "800px"
const SKELETONS = 5

/**
 * Infinite list for /explore: the server renders the first page, then more
 * pages stream in as the user nears the end. A "Load more" button is always
 * available as a keyboard/assistive-tech friendly fallback.
 */
export function ApiResults({
  filters,
  initialItems,
  total,
  savedIds,
  newSince,
}: {
  filters: ExploreFilters
  initialItems: Api[]
  total: number
  savedIds: string[]
  /** ISO cutoff from the server: APIs created after it get a "New" badge. */
  newSince: string
}) {
  const [items, setItems] = useState(initialItems)
  const [error, setError] = useState(false)
  const [loading, startLoading] = useTransition()
  const sentinel = useRef<HTMLDivElement>(null)
  // Guards against double-fetching the same offset (observer + click).
  const inFlight = useRef<number | null>(null)
  const [saved] = useState(() => new Set(savedIds))

  const hasMore = items.length < total

  const loadMore = useCallback(() => {
    const offset = items.length
    if (!hasMore || inFlight.current === offset) return
    inFlight.current = offset
    setError(false)
    startLoading(async () => {
      try {
        const { items: next } = await loadApiPage(filters, offset)
        setItems((prev) => {
          const seen = new Set(prev.map((api) => api.id))
          return [...prev, ...next.filter((api) => !seen.has(api.id))]
        })
        if (next.length === 0) setError(true)
      } catch {
        setError(true)
      } finally {
        inFlight.current = null
      }
    })
  }, [filters, hasMore, items.length])

  // Auto-load when the sentinel approaches the viewport.
  useEffect(() => {
    const node = sentinel.current
    if (!node || !hasMore || error) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) loadMore()
      },
      { rootMargin: `0px 0px ${PREFETCH_MARGIN} 0px` }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, error, loadMore])

  return (
    <>
      <ul className={GRID_CLASSES}>
        {items.map((api, index) => (
          <li key={api.id} className="contents">
            <ApiCard
              api={api}
              // Stagger only within each newly loaded page.
              index={index % initialItems.length}
              initiallySaved={saved.has(api.id)}
              isNew={api.createdAt >= newSince}
            />
          </li>
        ))}
        {loading &&
          Array.from({ length: SKELETONS }, (_, i) => (
            <li key={`skeleton-${i}`} className="contents">
              <CardSkeleton />
            </li>
          ))}
      </ul>

      <div ref={sentinel} aria-hidden="true" />

      <div className="mt-10 flex flex-col items-center gap-3">
        <p
          aria-live="polite"
          className="text-xs text-muted-foreground tabular-nums"
        >
          Showing {items.length} of {total} APIs
        </p>
        {hasMore && (
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-60"
          >
            {loading ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
            ) : error ? (
              <RotateCcw aria-hidden="true" className="size-4" />
            ) : null}
            {loading ? "Loading…" : error ? "Retry" : "Load more"}
          </button>
        )}
        {error && !loading && (
          <p role="alert" className="text-xs text-destructive">
            Couldn&apos;t load more APIs. Check your connection and retry.
          </p>
        )}
      </div>
    </>
  )
}
