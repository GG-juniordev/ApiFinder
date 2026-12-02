import { PageContainer } from "@/components/account/page-header"
import { CardSkeleton } from "@/components/explore/grid-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function SavedLoading() {
  return (
    <PageContainer className="max-w-[96rem]">
      <div className="space-y-3 pt-10 pb-8" role="status" aria-busy="true" aria-label="Loading saved APIs">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-2 border-b pb-3">
        <Skeleton className="h-9 w-72 max-w-full rounded-lg" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-7 w-20 rounded-full" />
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </PageContainer>
  )
}
