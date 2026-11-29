import Link from "next/link"
import { ArrowRight, Bookmark, WandSparkles } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { PricingBadge } from "@/components/explore/api-card"
import { DEFAULT_FILTERS, exploreHref } from "@/lib/apis/filters"
import type { Api } from "@/lib/apis/types"

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 })

/** Same-category alternatives, with shortcuts to compare them or browse more. */
export function SimilarApis({ apis, api }: { apis: Api[]; api: Api }) {
  if (apis.length === 0) return null

  return (
    <section aria-labelledby="similar-heading" className="mt-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="similar-heading" className="font-display text-lg font-semibold tracking-tight">
            Alternatives to {api.name}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Popular {api.category} APIs developers compare it with.
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Link
            href={`/ai?api=${encodeURIComponent(api.slug)}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-sky-700 transition-colors outline-none hover:bg-sky-500/10 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300"
          >
            <WandSparkles aria-hidden="true" className="size-3.5" />
            Compare with AI
          </Link>
          <Link
            href={exploreHref(DEFAULT_FILTERS, { category: api.category })}
            className="group inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            View all
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </Link>
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {apis.map((alt) => (
          <li key={alt.id}>
            <Link
              href={`/api/${alt.slug}`}
              className="group flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition-[border-color,box-shadow] duration-200 outline-none hover:border-foreground/20 hover:shadow-[0_10px_30px_-16px_rgb(0_0_0/0.35)] focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <div className="flex items-center gap-3">
                <ApiLogo name={alt.name} logoUrl={alt.logoUrl} className="size-11 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold tracking-tight">{alt.name}</p>
                  <p className="font-display text-[11px] text-muted-foreground">
                    {alt.protocol} · {alt.authType === "None" ? "No auth" : alt.authType}
                  </p>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 flex-1 text-sm text-muted-foreground">{alt.tagline}</p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <PricingBadge pricing={alt.pricing} />
                  <span
                    title={`${alt.popularityScore.toLocaleString("en")} saves`}
                    className="inline-flex items-center gap-1 font-display text-[11px] text-muted-foreground tabular-nums"
                  >
                    <Bookmark aria-hidden="true" className="size-3" />
                    {compact.format(alt.popularityScore)}
                    <span className="sr-only"> saves</span>
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 text-muted-foreground transition-[transform,color] group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
                />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
