import { PageContainer } from "@/components/account/page-header"
import { Skeleton } from "@/components/ui/skeleton"

export default function SavedLoading() {
  return (
    <PageContainer className="max-w-[96rem]">
      <div className="space-y-3 pt-10 pb-8" aria-busy="true" aria-label="Loading saved APIs">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-2 border-b pb-3">
        <Skeleton className="h-9 w-72 max-w-full rounded-lg" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-7 w-20 rounded-full" />
        ))}
      </div>
      <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[8/7] w-full rounded-2xl" />
            <div className="flex items-start gap-2.5 pt-3">
              <Skeleton className="size-8 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </PageContainer>
  )
}
