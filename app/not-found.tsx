import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Compass, House, WandSparkles } from "lucide-react"

import Icon from "@/components/ui/Icon"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
  description: "This page doesn't exist. Browse the API catalog instead.",
}

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"

/**
 * Root 404: unmatched URLs and `notFound()` calls without a closer
 * not-found.tsx. Renders inside the root layout only (no app chrome), and
 * stays a Server Component because Next.js ships it with every route.
 */
export default function NotFound() {
  return (
    <div
      className={cn(
        marketingFonts,
        "relative isolate flex min-h-svh flex-col bg-background font-text text-foreground"
      )}
    >
      {/* Faint grid, fading out from the top, as on the landing page. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] mask-[radial-gradient(ellipse_70%_55%_at_50%_0%,black_30%,transparent_100%)] bg-size-[48px_48px]"
      />

      <header className="mx-auto flex w-full max-w-6xl items-center px-4 py-5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <Icon eager className="size-8" />
          <span className="font-display text-sm font-semibold">API Finder</span>
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 pt-6 pb-20 text-center sm:px-6">
        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-display text-xs font-medium text-muted-foreground">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />
          Error 404
        </p>

        <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          This endpoint doesn&apos;t exist
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
          The page you asked for was moved, removed or never shipped. The
          catalog is still up, though.
        </p>

        {/* The 404, as an API would answer it. */}
        <figure className="mt-8 w-full overflow-hidden rounded-2xl bg-zinc-950 text-left shadow-[0_24px_60px_-24px_rgb(0_0_0/0.5)] ring-1 ring-zinc-800 dark:ring-white/10">
          <figcaption className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
            <span aria-hidden="true" className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-zinc-700" />
              <span className="size-2.5 rounded-full bg-zinc-700" />
              <span className="size-2.5 rounded-full bg-zinc-700" />
            </span>
            <span className="ml-2 font-display text-xs text-zinc-400">response.json</span>
          </figcaption>
          <pre className="overflow-x-auto px-4 py-4 font-display text-[13px] leading-6 text-zinc-300">
            <code>
              <span className="text-zinc-500">HTTP/1.1</span>{" "}
              <span className="font-semibold text-amber-400">404 Not Found</span>
              {"\n"}
              <span className="text-zinc-500">content-type: application/json</span>
              {"\n\n{\n  "}
              <span className="text-sky-300">&quot;error&quot;</span>
              {": "}
              <span className="text-emerald-300">&quot;route_not_found&quot;</span>
              {",\n  "}
              <span className="text-sky-300">&quot;message&quot;</span>
              {": "}
              <span className="text-emerald-300">&quot;No page matches this URL.&quot;</span>
              {",\n  "}
              <span className="text-sky-300">&quot;suggestion&quot;</span>
              {": "}
              <span className="text-emerald-300">&quot;/explore&quot;</span>
              {"\n}"}
            </code>
          </pre>
        </figure>

        <div className="mt-8 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Link
            href="/explore"
            className={cn(
              "group inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors hover:bg-sky-400",
              focusRing
            )}
          >
            <Compass aria-hidden="true" className="size-4" />
            Explore APIs
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </Link>
          <Link
            href="/ai"
            className={cn(
              "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted",
              focusRing
            )}
          >
            <WandSparkles aria-hidden="true" className="size-4 text-sky-500" />
            Ask AI
          </Link>
          <Link
            href="/"
            className={cn(
              "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              focusRing
            )}
          >
            <House aria-hidden="true" className="size-4" />
            Home
          </Link>
        </div>
      </main>
    </div>
  )
}
