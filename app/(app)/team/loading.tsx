import { Skeleton } from "@/components/ui/skeleton"

/** Team page skeleton: header, main card and the side column. */
export default function TeamLoading() {
  return (
    <div role="status" className="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6 sm:pt-8">
      <span className="sr-only">Loading your team…</span>
      <Skeleton className="h-8 w-28" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Skeleton className="h-80 rounded-2xl" />
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
