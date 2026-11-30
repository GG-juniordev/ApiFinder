import { Skeleton } from "@/components/ui/skeleton"

/**
 * Console skeleton. Rendered inside the (admin) layout, which has already
 * passed the admin check, so non-admins never see it.
 */
export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6" aria-busy="true" aria-label="Loading admin console">
      <Skeleton className="h-3.5 w-20" />
      <Skeleton className="mt-2.5 h-8 w-56" />
      <div className="mt-7 flex gap-6 border-b border-border pb-3">
        {["w-18", "w-26", "w-19"].map((w) => (
          <Skeleton key={w} className={`h-4 ${w}`} />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-border p-4 sm:p-5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="mt-4 h-8 w-16" />
            <Skeleton className="mt-2.5 h-3 w-32" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-8 h-4 w-32" />
      <div className="mt-3 divide-y divide-border rounded-xl border border-border">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="h-3 w-12" />
          </div>
        ))}
      </div>
    </div>
  )
}
