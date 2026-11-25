import { PageContainer } from "@/components/account/page-header"
import { Skeleton } from "@/components/ui/skeleton"

export default function SettingsLoading() {
  return (
    <PageContainer className="max-w-5xl">
      <div className="space-y-3 pt-10 pb-8" aria-busy="true" aria-label="Loading settings">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-8 md:grid-cols-[200px_minmax(0,1fr)] lg:gap-12">
        <div className="hidden space-y-1.5 md:block">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-lg" />
          ))}
        </div>
        <div className="rounded-2xl border bg-card">
          <div className="space-y-2 border-b px-6 py-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3.5 w-56" />
          </div>
          <div className="space-y-5 px-6 py-5">
            <div className="flex items-center gap-4">
              <Skeleton className="size-16 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-44" />
              </div>
            </div>
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
