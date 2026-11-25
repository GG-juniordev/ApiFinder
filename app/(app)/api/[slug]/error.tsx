"use client"

import Link from "next/link"
import { DatabaseZap, RotateCcw } from "lucide-react"

/** Shown if loading the API fails (e.g. the database is unreachable). */
export default function ApiDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-28 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
        <DatabaseZap aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-5 font-display text-xl font-semibold tracking-tight">
        We couldn&apos;t load this API
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Something went wrong while fetching it. Please try again in a moment.
      </p>
      {process.env.NODE_ENV === "development" && (
        <pre className="mt-4 max-w-full overflow-x-auto rounded-lg border bg-muted/50 px-3 py-2 text-left font-display text-xs text-muted-foreground">
          {error.message}
        </pre>
      )}
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Try again
        </button>
        <Link
          href="/explore"
          className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          Back to Explore
        </Link>
      </div>
    </div>
  )
}
