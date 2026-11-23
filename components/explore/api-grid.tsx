import Link from "next/link"
import { Bookmark, RotateCcw, SearchX } from "lucide-react"

import { ApiCard } from "@/components/explore/api-card"
import { GRID_CLASSES } from "@/components/explore/grid-skeleton"
import { activeFilterCount } from "@/lib/apis/filters"
import { getApis, getSavedApiIds } from "@/lib/apis/queries"
import type { ExploreFilters } from "@/lib/apis/types"

/** Streams in under <Suspense>; re-keyed by the page on every filter change. */
export async function ApiGrid({ filters }: { filters: ExploreFilters }) {
  const [apis, savedIds] = await Promise.all([
    getApis(filters),
    getSavedApiIds(),
  ])

  if (apis.length === 0) return <EmptyState filters={filters} />

  return (
    <section aria-labelledby="results-heading">
      <h2
        id="results-heading"
        aria-live="polite"
        className="mb-5 text-sm text-muted-foreground"
      >
        <span className="font-semibold text-foreground tabular-nums">
          {apis.length}
        </span>{" "}
        {apis.length === 1 ? "API" : "APIs"}
        {filters.saved && " saved"}
      </h2>
      <ul className={GRID_CLASSES}>
        {apis.map((api, index) => (
          <li key={api.id} className="contents">
            <ApiCard
              api={api}
              index={index}
              initiallySaved={savedIds.has(api.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function EmptyState({ filters }: { filters: ExploreFilters }) {
  const savedOnly = filters.saved && activeFilterCount(filters) === 1

  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
        {savedOnly ? (
          <Bookmark aria-hidden="true" className="size-6" />
        ) : (
          <SearchX aria-hidden="true" className="size-6" />
        )}
      </span>
      <h2 className="mt-5 font-display text-lg font-semibold tracking-tight">
        {savedOnly ? "No saved APIs yet" : "No APIs match your filters"}
      </h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        {savedOnly
          ? "Tap the bookmark on any API card to keep it here for later."
          : "Try a different category, language or pricing, or start over."}
      </p>
      <Link
        href="/explore"
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <RotateCcw aria-hidden="true" className="size-4" />
        {savedOnly ? "Browse all APIs" : "Reset filters"}
      </Link>
    </div>
  )
}
