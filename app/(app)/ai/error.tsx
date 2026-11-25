"use client"

import { RotateCcw, Sparkles } from "lucide-react"

/** Shown if loading the workspace fails (e.g. the AI migration isn't applied). */
export default function AiError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-28 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
        <Sparkles aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-5 font-display text-xl font-semibold tracking-tight">
        We couldn&apos;t open the AI Workspace
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Something went wrong while loading your project chats. Please try again in a moment.
      </p>
      {process.env.NODE_ENV === "development" && (
        <pre className="mt-4 max-w-full overflow-x-auto rounded-lg border bg-muted/50 px-3 py-2 text-left font-display text-xs text-muted-foreground">
          {error.message}
        </pre>
      )}
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <RotateCcw aria-hidden="true" className="size-4" />
        Try again
      </button>
    </div>
  )
}
