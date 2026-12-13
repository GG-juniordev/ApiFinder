import Link from "next/link"
import {
  ArrowRight,
  Bookmark,
  LogIn,
  RotateCcw,
  SearchX,
  Sparkle,
} from "lucide-react"

import { ApiResults } from "@/components/explore/api-results"
import { NEW_API_DAYS } from "@/lib/apis/constants"
import { activeFilterCount, exploreHref } from "@/lib/apis/filters"
import {
  getApiPage,
  getNewApiCount,
  getSavedApiIds,
  newApiCutoff,
} from "@/lib/apis/queries"
import type { ExploreFilters } from "@/lib/apis/types"

/**
 * Streams in under <Suspense>; re-keyed by the page on every filter change.
 * Renders only the first page on the server; ApiResults loads the rest.
 */
export async function ApiGrid({
  filters,
  signedIn,
}: {
  filters: ExploreFilters
  /** Visitors browse the public catalog; only "saved" needs an account. */
  signedIn: boolean
}) {
  if (filters.saved && !signedIn) return <SignInToSee />

  // "New" = added in the last NEW_API_DAYS days. Computed once per request
  // on the server, so every card (including later pages) uses one cutoff.
  const newSince = newApiCutoff()
  // The shortcut is for filtered views: the plain directory has the "Just
  // launched" strip, and "New" / "Newest" already show the new APIs.
  const showNewShortcut =
    filters.sort !== "recent" &&
    !filters.saved &&
    !filters.new &&
    (activeFilterCount(filters) > 0 || filters.sort !== "all")

  const [{ items, total }, savedIds, newCount] = await Promise.all([
    getApiPage(filters),
    getSavedApiIds(),
    showNewShortcut ? getNewApiCount(filters, newSince) : Promise.resolve(0),
  ])
  const count = total ?? items.length

  if (count === 0) return <EmptyState filters={filters} />

  return (
    <section aria-labelledby="results-heading">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="results-heading" className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground tabular-nums">
            {count}
          </span>{" "}
          {count === 1 ? "API" : "APIs"}
          {filters.saved && " saved"}
          {filters.q && (
            <>
              {" "}
              for{" "}
              <span className="font-medium text-foreground">
                &ldquo;{filters.q}&rdquo;
              </span>
            </>
          )}
          {filters.new && <span> added in the last {NEW_API_DAYS} days</span>}
          {filters.sort === "recent" && <span> · newest first</span>}
        </h2>

        {showNewShortcut && newCount > 0 && (
          <Link
            // The "Free" sort also filters; keep that as a pricing filter so
            // the newest list matches the count.
            href={exploreHref(filters, {
              sort: "recent",
              ...(filters.sort === "free" ? { pricing: "Free" as const } : {}),
            })}
            className="group inline-flex h-8 items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 pr-2.5 pl-3 text-xs font-medium text-sky-700 transition-colors outline-none hover:border-sky-500/50 hover:bg-sky-500/15 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300"
          >
            <Sparkle aria-hidden="true" className="size-3.5 fill-current" />
            <span>
              <span className="font-semibold tabular-nums">{newCount}</span> new
              in the last {NEW_API_DAYS} days
            </span>
            <span className="flex items-center gap-0.5 text-sky-700/80 dark:text-sky-300/80">
              See newest
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </span>
          </Link>
        )}
      </div>
      <ApiResults
        filters={filters}
        initialItems={items}
        total={count}
        savedIds={[...savedIds]}
        newSince={newSince}
      />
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
          : filters.q
            ? `Nothing matches “${filters.q}”. Try a broader term, another category, or start over.`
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

function SignInToSee() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
        <Bookmark aria-hidden="true" className="size-6" />
      </span>
      <h2 className="mt-5 font-display text-lg font-semibold tracking-tight">
        Log in to see your saved APIs
      </h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        Save APIs from any card or detail page and they collect here, on every
        device.
      </p>
      <Link
        href={`/login?next=${encodeURIComponent("/explore?saved=1")}`}
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <LogIn aria-hidden="true" className="size-4" />
        Log in
      </Link>
    </div>
  )
}
