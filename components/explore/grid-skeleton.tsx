import { cn } from "@/lib/utils"

/** Shared responsive grid (Mobbin density). */
export const GRID_CLASSES =
  "grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"

/** Moving highlight laid over a muted block. */
function Shimmer({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      <div className="absolute inset-0 bg-linear-to-r from-transparent via-foreground/[0.06] to-transparent motion-safe:animate-shimmer" />
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col">
      <Shimmer className="aspect-[8/7] rounded-2xl" />
      <div className="flex items-start gap-2.5 px-0.5 pt-3">
        <Shimmer className="size-8 rounded-lg" />
        <div className="flex-1 space-y-2 pt-0.5">
          <Shimmer className="h-3.5 w-2/3 rounded" />
          <Shimmer className="h-3 w-11/12 rounded" />
        </div>
        <Shimmer className="h-5 w-14 rounded-full" />
      </div>
    </div>
  )
}

export function GridSkeleton({ count = 10 }: { count?: number }) {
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
