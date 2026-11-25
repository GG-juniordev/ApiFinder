import { Skeleton } from "@/components/ui/skeleton"

const card = "rounded-xl border border-slate-200/80 bg-card dark:border-zinc-800/80"
const cardHeader =
  "flex h-11 shrink-0 items-center border-b border-slate-200/80 px-5 dark:border-zinc-800/80"

/** Same one-screen grid as the dashboard, so nothing jumps when data lands. */
export default function DashboardLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-7xl flex-col px-4 pb-10 sm:px-6 lg:h-[calc(100svh-4rem)] lg:overflow-hidden lg:pb-5"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      {/* Profile header */}
      <div className="flex shrink-0 flex-col gap-4 pt-6 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <Skeleton className="size-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-32 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
      </div>

      {/* Usage */}
      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`${card} space-y-2.5 p-4`}>
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-1 w-full rounded-full" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>

      {/* Projects | activity | side */}
      <div className="mt-4 grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_300px] xl:grid-rows-[minmax(0,1fr)]">
        <div className={`${card} overflow-hidden lg:col-start-1 lg:row-start-1`}>
          <div className={cardHeader}>
            <Skeleton className="h-4 w-24" />
          </div>
          {Array.from({ length: 4 }, (_, i) => (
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
              <Skeleton className="h-8 w-24 rounded-md" />
            </div>
          ))}
        </div>

        <div className={`${card} overflow-hidden lg:col-start-1 lg:row-start-2 xl:col-start-2 xl:row-start-1`}>
          <div className={cardHeader}>
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="space-y-4 px-5 py-4">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-7 rounded-full" />
                <Skeleton className="h-3.5 flex-1" />
                <Skeleton className="h-3 w-12" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:min-h-0 xl:col-start-3 xl:row-span-1">
          <div className={card}>
            <div className={cardHeader}>
              <Skeleton className="h-4 w-20" />
            </div>
            <div className="space-y-3 px-5 py-3">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="flex items-center gap-2.5">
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
            <div className="space-y-3 px-5 py-3">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex justify-between">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3.5 w-16" />
                </div>
              ))}
            </div>
          </div>
          <div className={`${card} lg:min-h-0 lg:flex-1`}>
            <div className={cardHeader}>
              <Skeleton className="h-4 w-36" />
            </div>
            <div className="px-5 py-3">
              <Skeleton className="h-7 w-20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
