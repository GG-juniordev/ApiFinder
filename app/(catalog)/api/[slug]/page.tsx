import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowUpRight, ChevronRight, Star, WandSparkles } from "lucide-react"

import { GetStarted } from "@/components/api-detail/get-started"
import { InfoSidebar } from "@/components/api-detail/info-sidebar"
import { QuickStart } from "@/components/api-detail/quick-start"
import { SaveButton } from "@/components/api-detail/save-button"
import { SimilarApis } from "@/components/api-detail/similar-apis"
import { TeamFavoriteButton } from "@/components/api-detail/team-favorite-button"
import { ApiLogo } from "@/components/app/api-logo"
import { PricingBadge } from "@/components/explore/api-card"
import { JsonLd } from "@/components/seo/json-ld"
import { categoryInfo, categoryPath } from "@/lib/apis/categories"
import {
  getApiBySlug,
  getSavedApiIds,
  newApiCutoff,
  getSimilarApis,
} from "@/lib/apis/queries"
import type { ApiDetails } from "@/lib/apis/types"
import { absoluteUrl, shareMetadata, SITE_NAME } from "@/lib/site"
import { getMembership, getTeamFavoriteIds } from "@/lib/team/queries"

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const api = await getApiBySlug(slug)
  if (!api) return { title: "API not found", robots: { index: false } }
  const title = `${api.name} API: Docs, SDKs & API Key`
  const description = `${api.tagline.replace(/[.\s]+$/, "")}. Compare ${api.name} pricing, SDKs for ${api.languages.slice(0, 4).join(", ") || "every language"}, install commands and the direct link to get your ${api.name} API key.`
  const path = `/api/${api.slug}`
  return {
    title,
    description,
    ...shareMetadata({ path, title, description, ownImages: true }),
  }
}

/** WebAPI + breadcrumb structured data for one catalog entry. */
function apiStructuredData(api: ApiDetails) {
  const url = absoluteUrl(`/api/${api.slug}`)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebAPI",
        "@id": `${url}#api`,
        name: `${api.name} API`,
        description: api.description || api.tagline,
        url,
        documentation: api.docsUrl,
        ...(api.logoUrl ? { image: absoluteUrl(api.logoUrl) } : {}),
        provider: {
          "@type": "Organization",
          name: api.name,
          ...(api.websiteUrl ? { url: api.websiteUrl } : {}),
        },
        ...(api.languages.length ? { keywords: api.languages.join(", ") } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: SITE_NAME,
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Explore APIs",
            item: absoluteUrl("/explore"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: categoryInfo(api.category)?.title ?? api.category,
            item: absoluteUrl(categoryPath(api.category)),
          },
          {
            "@type": "ListItem",
            position: 4,
            name: `${api.name} API`,
            item: url,
          },
        ],
      },
    ],
  }
}

/** The provider's website; without one, the docs' domain (e.g. platform.openai.com). */
function websiteFor(api: { websiteUrl: string | null; docsUrl: string }) {
  if (api.websiteUrl) return api.websiteUrl
  try {
    return new URL(api.docsUrl).origin
  } catch {
    return api.docsUrl
  }
}

export default async function ApiDetailPage({ params }: Props) {
  const { slug } = await params
  const api = await getApiBySlug(slug)
  if (!api) notFound()

  const [savedIds, similar, membership, teamFavoriteIds] = await Promise.all([
    getSavedApiIds(),
    getSimilarApis(api),
    getMembership(),
    getTeamFavoriteIds(),
  ])
  const categoryHref = categoryPath(api.category)
  const siteUrl = websiteFor(api)

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <JsonLd data={apiStructuredData(api)} />
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="pt-6">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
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
          <li className="shrink-0">
            <Link
              href={categoryHref}
              className="rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {api.category}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5" />
          </li>
          <li className="min-w-0">
            <span
              aria-current="page"
              className="block truncate font-medium text-foreground"
            >
              {api.name}
            </span>
          </li>
        </ol>
      </nav>

      {/* Header */}
      <header className="border-b border-border pt-8 pb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-start">
            <ApiLogo
              name={api.name}
              logoUrl={api.logoUrl}
              priority
              className="size-20 rounded-[1.4rem] shadow-[0_12px_30px_-14px_rgb(0_0_0/0.45),inset_0_0_0_1px_rgb(0_0_0/0.06)] sm:size-24"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                  {/* The name opens the official docs. */}
                  <a
                    href={api.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${api.name} documentation`}
                    className="group/docs inline-flex items-start gap-1 rounded-md underline-offset-[6px] outline-none hover:underline hover:decoration-foreground/30 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    {api.name}
                    <ArrowUpRight
                      aria-hidden="true"
                      className="mt-1 size-5 shrink-0 text-muted-foreground/60 transition-[color,translate] group-hover/docs:translate-x-0.5 group-hover/docs:-translate-y-0.5 group-hover/docs:text-foreground motion-reduce:transition-none sm:size-6"
                    />
                    <span className="sr-only">
                      (documentation, opens in a new tab)
                    </span>
                  </a>
                </h1>
                {/* Paid placement is always disclosed; it takes precedence over Featured. */}
                {api.isSponsored ? (
                  <span className="inline-flex items-center rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                    Sponsored
                  </span>
                ) : (
                  api.isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      <Star
                        aria-hidden="true"
                        className="size-3 fill-current"
                      />
                      Featured
                    </span>
                  )
                )}
              </div>
              <p className="mt-2 text-base font-medium text-pretty text-foreground/85 sm:text-lg">
                {api.tagline}
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">
                {api.description}
              </p>
              <ul
                aria-label="Highlights"
                className="mt-4 flex flex-wrap items-center gap-2"
              >
                <li>
                  <span className="inline-flex h-6 items-center rounded-md bg-sky-500/10 px-2 font-display text-[11px] font-semibold text-sky-700 ring-1 ring-sky-500/25 ring-inset dark:text-sky-300">
                    {api.protocol}
                  </span>
                </li>
                <li>
                  <PricingBadge pricing={api.pricing} />
                </li>
                <li>
                  <span className="inline-flex h-6 items-center rounded-md px-2 font-display text-[11px] text-muted-foreground ring-1 ring-border ring-inset">
                    {api.authType === "None" ? "No auth" : api.authType}
                  </span>
                </li>
                <li>
                  <Link
                    href={categoryHref}
                    className="inline-flex h-6 items-center rounded-md px-2 font-display text-[11px] text-muted-foreground ring-1 ring-border transition-colors outline-none ring-inset hover:text-foreground hover:ring-foreground/20 focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    {api.category}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <Link
              href={`/ai?api=${encodeURIComponent(api.slug)}`}
              className="col-span-2 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[background-color,translate] outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:translate-y-px"
            >
              <WandSparkles aria-hidden="true" className="size-4" />
              Ask AI about this API
            </Link>
            <SaveButton
              apiId={api.id}
              apiName={api.name}
              initiallySaved={savedIds.has(api.id)}
              initialSaves={api.popularityScore}
              isNew={api.createdAt >= newApiCutoff()}
            />
            {membership && (
              <TeamFavoriteButton
                apiId={api.id}
                apiName={api.name}
                teamName={membership.teamName}
                initiallyFavorite={teamFavoriteIds.has(api.id)}
              />
            )}
            <a
              href={siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Site
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
              <span className="sr-only">
                (opens {api.name}&apos;s website in a new tab)
              </span>
            </a>
          </div>
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-12">
        <div className="flex min-w-0 flex-col gap-12">
          <section aria-labelledby="quickstart-heading">
            <SectionHeading
              id="quickstart-heading"
              title="Quick install & SDKs"
              description="Official libraries, community favorites and a ready-to-run request."
            />
            <QuickStart
              apiName={api.name}
              apiSlug={api.slug}
              sdks={api.sdks}
              curlExample={api.curlExample}
              docsUrl={api.docsUrl}
            />
          </section>

          <section aria-labelledby="get-started-heading">
            <SectionHeading
              id="get-started-heading"
              title={`Start building with ${api.name}`}
              description="From credentials to your first working call."
            />
            <GetStarted api={api} />
          </section>
        </div>

        {/* Offset by the section heading height (title 1.75rem + gap 0.25rem +
            description 1.25rem + margin 1rem) so the card tops line up. Pinned
            while scrolling on screens tall enough to show all of it. */}
        <aside aria-label={`${api.name} details`} className="lg:pt-[4.25rem]">
          <div className="[@media(min-width:64rem)_and_(min-height:46rem)]:sticky [@media(min-width:64rem)_and_(min-height:46rem)]:top-20">
            <InfoSidebar api={api} />
          </div>
        </aside>
      </div>

      <SimilarApis apis={similar} api={api} />
    </div>
  )
}

function SectionHeading({
  id,
  title,
  description,
}: {
  id: string
  title: string
  description: string
}) {
  return (
    <div className="mb-4">
      <h2 id={id} className="font-display text-lg font-semibold tracking-tight">
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
