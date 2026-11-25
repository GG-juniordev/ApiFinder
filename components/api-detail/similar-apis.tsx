import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { PricingBadge } from "@/components/explore/api-card"
import { DEFAULT_FILTERS, exploreHref } from "@/lib/apis/filters"
import type { Api } from "@/lib/apis/types"

export function SimilarApis({
  apis,
  category,
}: {
  apis: Api[]
  category: Api["category"]
}) {
  if (apis.length === 0) return null

  return (
    <section aria-labelledby="similar-heading" className="mt-16">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="similar-heading"
            className="font-display text-lg font-semibold tracking-tight"
          >
            More in {category}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Popular alternatives developers compare it with.
          </p>
        </div>
        <Link
          href={exploreHref(DEFAULT_FILTERS, { category })}
          className="group inline-flex items-center gap-1 rounded-md text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          View all
          <ArrowRight
            aria-hidden="true"
            className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </div>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {apis.map((api) => (
          <li key={api.id}>
            <Link
              href={`/api/${api.slug}`}
              className="group flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition-[border-color,box-shadow] duration-200 outline-none hover:border-foreground/20 hover:shadow-[0_10px_30px_-16px_rgb(0_0_0/0.35)] focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <div className="flex items-center gap-3">
                <ApiLogo
                  name={api.name}
                  logoUrl={api.logoUrl}
                  className="size-11 rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold tracking-tight">
                    {api.name}
                  </p>
                  <p className="font-display text-[11px] text-muted-foreground">
                    {api.protocol} · {api.authType}
                  </p>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 flex-1 text-sm text-muted-foreground">
                {api.tagline}
              </p>
              <div className="mt-4 flex items-center justify-between">
                <PricingBadge pricing={api.pricing} />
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
