import { PageContainer } from "@/components/account/page-header"
import { Skeleton } from "@/components/ui/skeleton"

export default function SubmitLoading() {
  return (
    <PageContainer>
      <div className="space-y-3 pt-10 pb-8" aria-busy="true" aria-label="Loading submission form">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-[32rem] max-w-full" />
      </div>
      <div className="mb-8 flex gap-4 border-b pb-2.5">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-12">
        <div className="space-y-6">
          {[3, 3, 2].map((fields, i) => (
            <div key={i} className="rounded-2xl border bg-card">
              <div className="space-y-2 border-b px-6 py-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3.5 w-64" />
              </div>
              <div className="space-y-5 px-6 py-5">
                {Array.from({ length: fields }, (_, j) => (
                  <div key={j} className="space-y-2">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-9 w-full rounded-lg" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <Skeleton className="h-3 w-24" />
          <div className="rounded-2xl border p-5">
            <Skeleton className="aspect-[8/7] w-full rounded-2xl" />
            <div className="flex gap-2.5 pt-3">
              <Skeleton className="size-8 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
