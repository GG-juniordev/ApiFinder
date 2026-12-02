import { Skeleton } from "@/components/ui/skeleton"

const card = "rounded-xl border border-slate-200/80 bg-card dark:border-zinc-800/80"
const cardHeader =
  "flex h-11 shrink-0 items-center border-b border-slate-200/80 px-5 dark:border-zinc-800/80"

/** Same layout as the dashboard, so nothing jumps when data lands. */
export default function DashboardLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 sm:px-6" role="status" aria-busy="true" aria-label="Loading dashboard">
      {/* Profile header */}
      <div className="flex flex-col gap-4 pt-5 pb-4 sm:flex-row sm:items-center sm:justify-between sm:pt-6 sm:pb-5">
        <div className="flex items-center gap-3.5">
          <Skeleton className="size-11 rounded-full sm:size-12" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-lg sm:w-32" />
          <Skeleton className="size-9 rounded-lg sm:w-24" />
          <Skeleton className="h-9 flex-1 rounded-lg sm:w-36 sm:flex-none" />
        </div>
      </div>

      {/* Usage */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`${card} space-y-2.5 p-3.5 sm:p-4`}>
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-1 w-full rounded-full" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>

      {/* Main column | side column */}
      <div className="mt-3 grid grid-cols-1 items-start gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:gap-4">
          <div className={`${card} @container overflow-hidden`}>
            <div className={cardHeader}>
              <Skeleton className="h-4 w-24" />
            </div>
            {Array.from({ length: 3 }, (_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 border-b border-slate-200/80 px-5 py-3.5 last:border-0 dark:border-zinc-800/80"
              >
                <Skeleton className="size-8 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-1/2" />
                  <div className="flex gap-1">
                    <Skeleton className="h-5 w-14" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                </div>
                <Skeleton className="size-8 rounded-md @sm:w-24" />
              </div>
            ))}
          </div>

          <div className={card}>
            <div className={cardHeader}>
              <Skeleton className="h-4 w-28" />
            </div>
            <div className="space-y-4 px-5 py-4">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-7 rounded-full" />
                  <Skeleton className="h-3.5 flex-1" />
                  <Skeleton className="h-3 w-12" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-1">
          <div className={card}>
            <div className={cardHeader}>
              <Skeleton className="h-4 w-20" />
            </div>
            <div className="grid grid-cols-2 gap-x-1 p-2">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex h-9 items-center gap-2 px-2">
                  <Skeleton className="size-5 rounded-[5px]" />
                  <Skeleton className="h-3.5 flex-1" />
                </div>
              ))}
            </div>
          </div>
          <div className={card}>
            <div className={cardHeader}>
              <Skeleton className="h-4 w-32" />
            </div>
            <div className="px-5 py-1">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex h-9 items-center justify-between">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3.5 w-16" />
                </div>
              ))}
            </div>
          </div>
          <div className={`${card} md:col-span-2 lg:col-span-1`}>
            <div className={cardHeader}>
              <Skeleton className="h-4 w-36" />
            </div>
            <div className="space-y-3 px-5 py-3">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
