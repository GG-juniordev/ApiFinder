/** Instant shell while navigating to /ai or between chats. */
export default function AiLoading() {
  return (
    <div className="flex h-svh overflow-hidden">
      <div className="hidden w-72 shrink-0 space-y-2 border-r bg-sidebar p-3 lg:block">
        <div className="h-9 rounded-lg bg-muted" />
        <div className="h-8 rounded-lg bg-muted/70" />
        <div className="space-y-1.5 pt-4">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="h-8 rounded-lg bg-muted/50" />
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-12 border-b" />
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-4 pt-16">
          <div className="size-14 rounded-2xl bg-muted" />
          <div className="mt-5 h-8 w-72 max-w-full rounded-lg bg-muted" />
          <div className="mt-3 h-4 w-96 max-w-full rounded bg-muted/70" />
        </div>
        <div className="mx-auto w-full max-w-4xl px-3 pb-5 sm:px-6">
          <div className="h-16 rounded-2xl border bg-card" />
        </div>
      </div>
    </div>
  )
}
