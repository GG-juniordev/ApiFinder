import Link from "next/link"
import { ArrowLeft, SearchX } from "lucide-react"

export default function ApiNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-28 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground ring-1 ring-border">
        <SearchX aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-5 font-display text-xl font-semibold tracking-tight">
        We couldn&apos;t find that API
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        It may have been renamed or removed from the directory. Browse the
        catalog to find what you&apos;re looking for.
      </p>
      <Link
        href="/explore"
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to Explore
      </Link>
    </div>
  )
}
