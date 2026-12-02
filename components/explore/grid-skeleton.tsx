import { cn } from "@/lib/utils"

/** Shared responsive grid: bordered cards, at most four per row. */
export const GRID_CLASSES =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"

/** Moving highlight laid over a muted block. */
function Shimmer({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      <div className="absolute inset-0 bg-linear-to-r from-transparent via-foreground/6 to-transparent motion-safe:animate-shimmer" />
    </div>
  )
}

/** Same shape as ApiCardView: header, tagline, chips, footer. */
export function CardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-xl border border-border bg-card"
    >
      <div className="p-5 pb-4">
        <div className="flex items-start gap-3.5">
          <Shimmer className="size-11 rounded-xl" />
          <div className="flex-1 space-y-2 pt-1">
            <Shimmer className="h-3.5 w-1/2 rounded" />
            <Shimmer className="h-3 w-1/3 rounded" />
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <Shimmer className="h-3 w-full rounded" />
          <Shimmer className="h-3 w-3/4 rounded" />
        </div>
        <div className="mt-5 flex gap-1.5">
          <Shimmer className="h-5 w-11 rounded-md" />
          <Shimmer className="h-5 w-14 rounded-md" />
          <Shimmer className="h-5 w-16 rounded-md" />
        </div>
      </div>
      <div className="flex h-12 items-center justify-between border-t border-border bg-muted/30 pr-3 pl-4">
        <Shimmer className="h-6 w-16 rounded-full" />
        <Shimmer className="h-5 w-28 rounded" />
      </div>
    </div>
  )
}

export function GridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading APIs">
      <Shimmer className="mb-5 h-4 w-28 rounded" />
      <div className={GRID_CLASSES}>
        {Array.from({ length: count }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
      <span className="sr-only">Loading APIs…</span>
    </div>
  )
}
