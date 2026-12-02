"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { AlertTriangle, RotateCcw } from "lucide-react"

/**
 * Fallback for any route without its own error.tsx (dashboard, saved,
 * settings, submit, team, checkout, pricing…) and for errors thrown in their
 * layouts. Renders inside the root layout, so theme and fonts still apply.
 */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    console.error(error)
    // Move focus here so keyboard and screen reader users notice the change.
    heading.current?.focus()
  }, [error])

  return (
    <main
      role="alert"
      className="flex min-h-svh flex-col items-center justify-center bg-background px-6 py-24 text-center text-foreground"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
        <AlertTriangle aria-hidden="true" className="size-6" />
      </span>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mt-5 font-display text-xl font-semibold tracking-tight outline-none"
      >
        Something went wrong
      </h1>
      <p className="mt-2 max-w-md text-sm text-pretty text-muted-foreground">
        This page hit an unexpected error. Try again, and if it keeps happening,
        let us know at support@apifinder.app.
        {error.digest && (
          <span className="mt-1 block font-display text-xs">
            Reference: {error.digest}
          </span>
        )}
      </p>
      {process.env.NODE_ENV === "development" && (
        <pre className="mt-4 max-w-full overflow-x-auto rounded-lg border bg-muted/50 px-3 py-2 text-left font-display text-xs text-muted-foreground">
          {error.message}
        </pre>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          Go home
        </Link>
      </div>
    </main>
  )
}
