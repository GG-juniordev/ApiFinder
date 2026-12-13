import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { FreshnessLabel, NewBadge } from "@/components/explore/api-card"
import { NEW_API_DAYS } from "@/lib/apis/constants"
import type { Api } from "@/lib/apis/types"
import { cn } from "@/lib/utils"

/**
 * "Just launched": a compact strip of the newest APIs (added in the last
 * NEW_API_DAYS days), used above the /explore grid and on the landing page.
 * Renders nothing when there's nothing new. Theme tokens throughout, so it
 * fits the app and the (theme-following) marketing surface alike.
 *
 * Phones: one swipeable row (snap, ~80% wide cards). lg+: a 4-column grid.
 * Every card is a plain link, so Tab walks the strip and scrolls it.
 */
export function JustLaunched({
  apis,
  title = "Just launched",
  viewAll,
  className,
}: {
  apis: Pick<Api, "id" | "slug" | "name" | "tagline" | "logoUrl" | "category" | "createdAt">[]
  title?: string
  viewAll: { href: string; label: string }
  className?: string
}) {
  if (apis.length === 0) return null
  const headingId = "just-launched-heading"

  return (
    <section aria-labelledby={headingId} className={className}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={headingId} className="flex min-w-0 items-center gap-2 text-sm font-semibold tracking-tight">
          <span aria-hidden="true" className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-full rounded-full bg-sky-400 opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex size-2 rounded-full bg-sky-500" />
          </span>
          {title}
          <span className="hidden truncate text-xs font-normal text-muted-foreground sm:inline">
            · added in the last {NEW_API_DAYS} days
          </span>
        </h2>
        <Link
          href={viewAll.href}
          className="group inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-sky-700 transition-colors outline-none hover:bg-sky-500/10 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300"
        >
          {viewAll.label}
          <ArrowRight
            aria-hidden="true"
            className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </div>

      <ul
        className={cn(
          "-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden",
          "lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:py-0"
        )}
      >
        {apis.map((api) => (
          <li key={api.id} className="w-[min(18rem,80vw)] shrink-0 snap-start lg:w-auto">
            <Link
              href={`/api/${api.slug}`}
              className="group/launch flex h-full items-start gap-3 rounded-xl border border-sky-500/35 bg-card bg-[linear-gradient(rgb(14_165_233/0.04),rgb(14_165_233/0.04))] p-3.5 transition-[border-color,box-shadow] duration-200 outline-none hover:border-sky-500/60 hover:shadow-[0_10px_28px_-18px_rgb(14_165_233/0.6)] focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
            >
              <ApiLogo name={api.name} logoUrl={api.logoUrl} className="size-10 rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold tracking-tight text-foreground">
                    {api.name}
                  </span>
                  <NewBadge />
                </span>
                <span className="mt-0.5 block truncate text-xs leading-5 text-muted-foreground">
                  {api.tagline}
                </span>
                <span className="mt-1 block truncate text-[11px] leading-4 text-muted-foreground">
                  {api.category}
                  <span aria-hidden="true" className="text-muted-foreground/50">
                    {" "}
                    ·{" "}
                  </span>
                  <FreshnessLabel addedAt={api.createdAt} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
