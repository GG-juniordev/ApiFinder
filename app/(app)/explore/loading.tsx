import { GridSkeleton } from "@/components/explore/grid-skeleton"

/** Instant shell while navigating to /explore. */
export default function ExploreLoading() {
  return (
    <div className="mx-auto max-w-[96rem] px-4 pb-24 sm:px-6">
      <div className="space-y-3 pt-8 pb-6">
        <div className="h-3 w-20 rounded bg-muted" />
        <div className="h-9 w-56 rounded-lg bg-muted" />
        <div className="h-4 w-96 max-w-full rounded bg-muted" />
      </div>
      <div className="mb-6 flex gap-2 border-b border-border pb-3">
        <div className="h-10 w-80 max-w-full rounded-xl bg-muted" />
      </div>
      <GridSkeleton />
    </div>
  )
}
