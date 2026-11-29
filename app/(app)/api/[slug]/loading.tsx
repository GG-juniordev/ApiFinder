/** Skeleton matching the API page layout, shown while it streams in. */
function Bone({ className }: { className: string }) {
  return (
    <div
      className={`rounded-md bg-muted motion-safe:animate-pulse ${className}`}
    />
  )
}

export default function ApiDetailLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading API"
      className="mx-auto max-w-7xl px-4 pb-24 sm:px-6"
    >
      <Bone className="mt-7 h-4 w-48" />

      {/* Hero */}
      <div className="flex flex-col gap-6 border-b border-border pt-8 pb-8 lg:flex-row lg:justify-between">
        <div className="flex flex-col gap-5 sm:flex-row">
          <Bone className="size-20 rounded-[1.4rem] sm:size-24" />
          <div className="flex flex-col gap-3">
            <Bone className="h-9 w-48" />
            <Bone className="h-6 w-72 max-w-full" />
            <Bone className="h-4 w-96 max-w-full" />
            <Bone className="h-4 w-80 max-w-full" />
            <div className="mt-1 flex gap-2">
              <Bone className="h-6 w-14" />
              <Bone className="h-6 w-20" />
              <Bone className="h-6 w-16" />
              <Bone className="h-6 w-24" />
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Bone className="h-10 w-48 rounded-lg" />
          <Bone className="h-10 w-24 rounded-lg" />
          <Bone className="h-10 w-20 rounded-lg" />
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-12">
        <div className="flex flex-col gap-12">
          <div>
            <Bone className="mb-4 h-6 w-48" />
            <div className="rounded-2xl border border-border p-5">
              <div className="flex gap-4">
                {Array.from({ length: 5 }, (_, i) => (
                  <Bone key={i} className="h-5 w-16" />
                ))}
              </div>
              <Bone className="mt-6 h-12 w-full rounded-xl" />
            </div>
          </div>
          {/* Start building: four steps */}
          <div>
            <Bone className="mb-4 h-6 w-56" />
            <div className="space-y-6 rounded-2xl border border-border p-6">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex gap-4">
                  <Bone className="size-10 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2 pt-1.5">
                    <Bone className="h-4 w-40" />
                    <Bone className="h-3.5 w-3/4" />
                    <Bone className="h-9 w-36 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* Sidebar, offset by the heading bone (h-6 + mb-4) so the card tops line up. */}
        <div className="flex flex-col gap-5 lg:mt-10">
          <Bone className="h-56 w-full rounded-2xl" />
          <Bone className="h-64 w-full rounded-2xl" />
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}
