import { Suspense } from "react"
import type { Metadata } from "next"
import { cookies } from "next/headers"

import { BackToTop } from "@/components/app/back-to-top"
import { ApiGrid } from "@/components/explore/api-grid"
import { FilterBar } from "@/components/explore/filter-bar"
import { GridSkeleton } from "@/components/explore/grid-skeleton"
import { WelcomeBanner } from "@/components/explore/welcome-banner"
import { filtersKey, parseExploreFilters } from "@/lib/apis/filters"
import { getApiCount, getCategoryCounts } from "@/lib/apis/queries"
import { getCurrentUser } from "@/lib/auth/dal"
import { WELCOME_COOKIE } from "@/lib/auth/welcome"
import { CATALOG_SIZE_LABEL } from "@/lib/marketing/showcase"
import { shareMetadata } from "@/lib/site"

const EXPLORE_DESCRIPTION = `Browse ${CATALOG_SIZE_LABEL} curated APIs for developers by category, protocol, language and pricing, with direct API key links, SDK install commands and docs for every API.`

const EXPLORE_TITLE = `Explore ${CATALOG_SIZE_LABEL} APIs — Developer API Directory`

export const metadata: Metadata = {
  title: EXPLORE_TITLE,
  description: EXPLORE_DESCRIPTION,
  // Filter and search variants are the same directory page (one canonical).
  ...shareMetadata({ path: "/explore", title: EXPLORE_TITLE, description: EXPLORE_DESCRIPTION }),
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [params, user, apiCount, categoryCounts, cookieStore] =
    await Promise.all([
      searchParams,
      getCurrentUser(),
      getApiCount(),
      getCategoryCounts(),
      cookies(),
    ])

  const filters = parseExploreFilters(params)
  const welcome = cookieStore.get(WELCOME_COOKIE)?.value

  // Lightweight aggregates only: the APIs themselves are paginated below.
  const categoryTotal = Object.keys(categoryCounts).length

  return (
    <div className="mx-auto max-w-[96rem] px-4 pb-24 sm:px-6">
      {user && welcome && (
        <WelcomeBanner
          name={user.name}
          kind={welcome === "new" ? "new" : "back"}
        />
      )}

      <header className="flex flex-wrap items-end justify-between gap-4 pt-8 pb-6">
        <div>
          <p className="font-display text-xs font-medium tracking-wider text-sky-600 uppercase dark:text-sky-400">
            Directory
          </p>
          <h1
            id="explore-heading"
            tabIndex={-1}
            className="mt-1.5 font-display text-3xl font-semibold tracking-tight outline-none sm:text-4xl"
          >
            Explore APIs
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Discover, compare and integrate {apiCount} APIs across{" "}
            {categoryTotal} categories, with code in any language.
          </p>
        </div>
      </header>

      <FilterBar
        filters={filters}
        categoryCounts={categoryCounts}
        total={apiCount}
      />

      <div className="pt-6">
        {/* Re-keyed per filter set so the skeleton shows while results stream. */}
        <Suspense key={filtersKey(filters)} fallback={<GridSkeleton />}>
          <ApiGrid filters={filters} signedIn={Boolean(user)} />
        </Suspense>
      </div>

      <BackToTop focusTargetId="explore-heading" />
    </div>
  )
}
