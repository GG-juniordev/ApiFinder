import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronRight } from "lucide-react"

import { BackToTop } from "@/components/app/back-to-top"
import { ApiGrid } from "@/components/explore/api-grid"
import { FilterBar } from "@/components/explore/filter-bar"
import { GridSkeleton } from "@/components/explore/grid-skeleton"
import { JsonLd } from "@/components/seo/json-ld"
import {
  CATEGORY_INFO,
  categoryBySlug,
  categoryPath,
} from "@/lib/apis/categories"
import { DEFAULT_FILTERS } from "@/lib/apis/filters"
import { getApiPage, getCategoryCounts, getNewApiCount, newApiCutoff } from "@/lib/apis/queries"
import type { ExploreFilters } from "@/lib/apis/types"
import { getCurrentUser } from "@/lib/auth/dal"
import { absoluteUrl, shareMetadata, SITE_NAME } from "@/lib/site"

type Props = { params: Promise<{ category: string }> }

export function generateStaticParams() {
  return CATEGORY_INFO.map((c) => ({ category: c.slug }))
}

/** Only the known categories exist: anything else is a real 404. */
export const dynamicParams = false

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const info = categoryBySlug((await params).category)
  if (!info) return { title: "Category not found", robots: { index: false } }
  const title = `Best ${info.title} for Developers`
  return {
    title,
    description: info.intro,
    ...shareMetadata({
      path: categoryPath(info.category),
      title,
      description: info.intro,
    }),
  }
}

export default async function CategoryPage({ params }: Props) {
  const info = categoryBySlug((await params).category)
  if (!info) notFound()

  const filters: ExploreFilters = { ...DEFAULT_FILTERS, category: info.category }
  const [user, categoryCounts, firstPage, newCount] = await Promise.all([
    getCurrentUser(),
    getCategoryCounts(),
    getApiPage(filters),
    getNewApiCount(DEFAULT_FILTERS, newApiCutoff()),
  ])
  const count = categoryCounts[info.category] ?? firstPage.items.length
  const url = absoluteUrl(categoryPath(info.category))

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        url,
        name: `${info.title} | ${SITE_NAME}`,
        description: info.intro,
        isPartOf: { "@id": `${absoluteUrl("/")}#website` },
        mainEntity: { "@id": `${url}#list` },
      },
      {
        "@type": "ItemList",
        "@id": `${url}#list`,
        name: info.title,
        numberOfItems: count,
        itemListElement: firstPage.items.map((api, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: absoluteUrl(`/api/${api.slug}`),
          name: `${api.name} API`,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Explore APIs", item: absoluteUrl("/explore") },
          { "@type": "ListItem", position: 3, name: info.title, item: url },
        ],
      },
    ],
  }

  return (
    <div className="mx-auto max-w-[96rem] px-4 pb-24 sm:px-6">
      <JsonLd data={structuredData} />

      <nav aria-label="Breadcrumb" className="pt-6">
        <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href="/explore"
              className="rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              Explore
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5" />
          </li>
          <li>
            <span aria-current="page" className="font-medium text-foreground">
              {info.category}
            </span>
          </li>
        </ol>
      </nav>

      <header className="pt-6 pb-6">
        <p className="font-display text-xs font-medium tracking-wider text-sky-600 uppercase dark:text-sky-400">
          {count} {count === 1 ? "API" : "APIs"}
        </p>
        <h1
          id="explore-heading"
          tabIndex={-1}
          className="mt-1.5 font-display text-3xl font-semibold tracking-tight outline-none sm:text-4xl"
        >
          {info.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-pretty text-muted-foreground">
          {info.intro}
        </p>
      </header>

      <FilterBar
        newCount={newCount}
        filters={filters}
        categoryCounts={categoryCounts}
        total={Object.values(categoryCounts).reduce((a, b) => a + b, 0)}
      />

      <div className="pt-6">
        <Suspense fallback={<GridSkeleton />}>
          <ApiGrid filters={filters} signedIn={Boolean(user)} />
        </Suspense>
      </div>

      <nav aria-labelledby="other-categories" className="mt-16">
        <h2
          id="other-categories"
          className="font-display text-lg font-semibold tracking-tight"
        >
          Other API categories
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {CATEGORY_INFO.filter((c) => c.slug !== info.slug).map((c) => (
            <li key={c.slug}>
              <Link
                href={categoryPath(c.category)}
                className="inline-flex h-8 items-center rounded-full border border-border px-3 text-sm text-muted-foreground transition-colors outline-none hover:border-foreground/20 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                {c.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <BackToTop focusTargetId="explore-heading" />
    </div>
  )
}
