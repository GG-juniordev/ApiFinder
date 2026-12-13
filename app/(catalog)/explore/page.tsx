import { Suspense } from "react"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { BackToTop } from "@/components/app/back-to-top"
import { ApiGrid } from "@/components/explore/api-grid"
import { FilterBar } from "@/components/explore/filter-bar"
import { GridSkeleton } from "@/components/explore/grid-skeleton"
import { JustLaunched } from "@/components/explore/just-launched"
import { WelcomeBanner } from "@/components/explore/welcome-banner"
import { JsonLd } from "@/components/seo/json-ld"
import { CATEGORY_INFO, categoryPath } from "@/lib/apis/categories"
import {
  DEFAULT_FILTERS,
  activeFilterCount,
  exploreHref,
  filtersKey,
  parseExploreFilters,
} from "@/lib/apis/filters"
import {
  getApiCount,
  getApiPage,
  getCategoryCounts,
  getJustLaunchedApis,
  getNewApiCount,
  newApiCutoff,
} from "@/lib/apis/queries"
import { getCurrentUser } from "@/lib/auth/dal"
import { WELCOME_COOKIE } from "@/lib/auth/welcome"
import { CATALOG_SIZE_LABEL } from "@/lib/marketing/showcase"
import { absoluteUrl, shareMetadata, SITE_NAME } from "@/lib/site"

const EXPLORE_DESCRIPTION = `Compare ${CATALOG_SIZE_LABEL} curated REST, GraphQL, WebSocket and gRPC APIs by category, language and pricing, with direct API key links, SDK install commands and docs for every API.`

const EXPLORE_TITLE = `Explore ${CATALOG_SIZE_LABEL} APIs — API Directory for Developers`

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams
}): Promise<Metadata> {
  const filters = parseExploreFilters(await searchParams)
  // A category-only filter is the same list as that category's landing page:
  // point search engines there. Every other variant is the directory itself.
  const path =
    filters.category &&
    activeFilterCount(filters) === 1 &&
    filters.sort === DEFAULT_FILTERS.sort
      ? categoryPath(filters.category)
      : "/explore"
  return {
    title: EXPLORE_TITLE,
    description: EXPLORE_DESCRIPTION,
    ...shareMetadata({ path, title: EXPLORE_TITLE, description: EXPLORE_DESCRIPTION }),
  }
}

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const params = await searchParams
  const filters = parseExploreFilters(params)
  // "Just launched" only on the plain directory: no search, filter or sort.
  const showSpotlight =
    activeFilterCount(filters) === 0 && filters.sort === DEFAULT_FILTERS.sort

  const [user, apiCount, categoryCounts, cookieStore, topApis, newCount, launched] =
    await Promise.all([
      getCurrentUser(),
      getApiCount(),
      getCategoryCounts(),
      cookies(),
      getApiPage(DEFAULT_FILTERS), // cached: the same first page the grid shows
      getNewApiCount(DEFAULT_FILTERS, newApiCutoff()), // the "New" pill
      showSpotlight ? getJustLaunchedApis(4) : Promise.resolve([]),
    ])

  const welcome = cookieStore.get(WELCOME_COOKIE)?.value

  // Lightweight aggregates only: the APIs themselves are paginated below.
  const categoryTotal = Object.keys(categoryCounts).length

  const url = absoluteUrl("/explore")
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        url,
        name: `Explore APIs | ${SITE_NAME}`,
        description: EXPLORE_DESCRIPTION,
        isPartOf: { "@id": `${absoluteUrl("/")}#website` },
        mainEntity: { "@id": `${url}#list` },
      },
      {
        "@type": "ItemList",
        "@id": `${url}#list`,
        name: "Developer API directory",
        numberOfItems: apiCount,
        itemListElement: topApis.items.map((api, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: absoluteUrl(`/api/${api.slug}`),
          name: `${api.name} API`,
        })),
      },
    ],
  }

  return (
    <div className="mx-auto max-w-[96rem] px-4 pb-24 sm:px-6">
      <JsonLd data={structuredData} />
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
        newCount={newCount}
      />

      <JustLaunched
        apis={launched}
        viewAll={{
          href: exploreHref(DEFAULT_FILTERS, { sort: "recent" }),
          label: "View all new",
        }}
        className="pt-6"
      />

      <div className="pt-6">
        {/* Re-keyed per filter set so the skeleton shows while results stream. */}
        <Suspense key={filtersKey(filters)} fallback={<GridSkeleton />}>
          <ApiGrid filters={filters} signedIn={Boolean(user)} />
        </Suspense>
      </div>

      <nav aria-labelledby="browse-categories" className="mt-16">
        <h2
          id="browse-categories"
          className="font-display text-lg font-semibold tracking-tight"
        >
          Browse APIs by category
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {CATEGORY_INFO.map((c) => (
            <li key={c.slug}>
              <Link
                href={categoryPath(c.category)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-sm text-muted-foreground transition-colors outline-none hover:border-foreground/20 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                {c.title}
                <span className="text-xs tabular-nums opacity-70">
                  {categoryCounts[c.category] ?? 0}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <BackToTop focusTargetId="explore-heading" />
    </div>
  )
}
