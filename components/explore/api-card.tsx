"use client"

import { useState, useTransition, type CSSProperties } from "react"
import Link from "next/link"
import { Bookmark, BookmarkCheck, Sparkles, Star } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { setApiSaved } from "@/lib/apis/actions"
import type { Pricing } from "@/lib/apis/constants"
import type { Api } from "@/lib/apis/types"
import { cn } from "@/lib/utils"

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
})

const pricingStyles: Record<Pricing, string> = {
  Free: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  Freemium: "bg-sky-500/10 text-sky-700 ring-sky-500/25 dark:text-sky-300",
  Paid: "bg-zinc-500/10 text-zinc-700 ring-zinc-500/25 dark:text-zinc-300",
}

export function PricingBadge({ pricing }: { pricing: Pricing }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full px-2 text-[10px] font-semibold tracking-wide ring-1 ring-inset",
        pricingStyles[pricing]
      )}
    >
      {pricing}
    </span>
  )
}

/** Shared look for the floating action buttons on the preview. */
const actionClasses =
  "relative flex size-9 items-center justify-center rounded-full border border-white/60 bg-white/85 text-zinc-700 shadow-[0_4px_14px_-4px_rgb(0_0_0/0.35)] backdrop-blur-md transition-[transform,background-color,color,opacity] duration-200 outline-none hover:scale-105 hover:bg-white hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:bg-zinc-900 dark:hover:text-white"

export function ApiCard({
  api,
  initiallySaved,
  index = 0,
}: {
  api: Api
  initiallySaved: boolean
  /** Position in the grid: staggers the entrance and eager-loads the first row. */
  index?: number
}) {
  const [saved, setSaved] = useState(initiallySaved)
  const [saves, setSaves] = useState(api.popularityScore)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function toggleSave() {
    const next = !saved
    // Optimistic: update instantly, reconcile if the server rejects it.
    setSaved(next)
    setSaves((n) => n + (next ? 1 : -1))
    setError(null)
    startTransition(async () => {
      const result = await setApiSaved(api.id, next)
      if (!result.ok) {
        setSaved(!next)
        setSaves((n) => n + (next ? -1 : 1))
        setError(result.error)
      }
    })
  }

  const extraLanguages = api.languages.length - 2

  return (
    <article
      className="group/card relative flex flex-col [contain-intrinsic-size:auto_320px] [content-visibility:auto] motion-safe:animate-in motion-safe:duration-500 motion-safe:fill-mode-both motion-safe:fade-in motion-safe:slide-in-from-bottom-3"
      style={
        { animationDelay: `${Math.min(index, 14) * 35}ms` } as CSSProperties
      }
    >
      {/* ------------------------------ Preview ------------------------------ */}
      <div
        className={cn(
          "relative isolate aspect-[8/7] overflow-hidden rounded-2xl border border-border bg-linear-to-b from-muted/70 to-muted/20",
          "transition-[border-color,box-shadow,translate] duration-300 ease-out",
          "group-hover/card:border-foreground/20 group-hover/card:shadow-[0_10px_30px_-14px_rgb(0_0_0/0.35)]",
          "motion-reduce:transition-none"
        )}
      >
        {/* Dot grid */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(rgb(127_127_127/0.22)_1px,transparent_1px)] mask-[radial-gradient(ellipse_70%_70%_at_50%_45%,black_20%,transparent_80%)] bg-size-[14px_14px]"
        />

        {api.isFeatured && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 backdrop-blur-sm dark:text-amber-300">
            <Star aria-hidden="true" className="size-3 fill-current" />
            Featured
          </span>
        )}

        {/* Logo */}
        <div className="absolute inset-0 flex items-center justify-center pb-6">
          <ApiLogo
            name={api.name}
            logoUrl={api.logoUrl}
            priority={index < 5}
            className="size-[30%] min-w-16 shadow-[0_12px_30px_-12px_rgb(0_0_0/0.45),inset_0_0_0_1px_rgb(0_0_0/0.06)] transition-transform duration-500 ease-out group-hover/card:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover/card:transform-none"
          />
        </div>

        {/* Protocol + languages */}
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-1">
          <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 font-display text-[10px] font-semibold text-sky-700 ring-1 ring-sky-500/25 ring-inset dark:text-sky-300">
            {api.protocol}
          </span>
          {api.languages.slice(0, 2).map((language) => (
            <span
              key={language}
              className="rounded-md bg-background/70 px-1.5 py-0.5 font-display text-[10px] text-muted-foreground ring-1 ring-border backdrop-blur-sm ring-inset"
            >
              {language}
            </span>
          ))}
          {extraLanguages > 0 && (
            <span className="rounded-md px-1 py-0.5 font-display text-[10px] text-muted-foreground">
              +{extraLanguages}
            </span>
          )}
        </div>
      </div>

      {/* Quick actions (hover / focus; always visible on touch) */}
      <div
        className={cn(
          "absolute top-3 right-3 z-20 flex flex-col gap-2 transition-[opacity,translate] duration-200",
          "translate-x-1 opacity-0 group-focus-within/card:translate-x-0 group-focus-within/card:opacity-100 group-hover/card:translate-x-0 group-hover/card:opacity-100",
          "[@media(hover:none)]:translate-x-0 [@media(hover:none)]:opacity-100",
          saved && "translate-x-0 opacity-100"
        )}
      >
        <button
          type="button"
          onClick={toggleSave}
          disabled={pending}
          aria-pressed={saved}
          aria-label={
            saved ? `Remove ${api.name} from saved` : `Save ${api.name}`
          }
          title={saved ? "Saved" : "Save"}
          className={cn(
            actionClasses,
            saved &&
              "border-sky-500/50 bg-sky-500 text-zinc-950 hover:bg-sky-400 hover:text-zinc-950 dark:border-sky-400/50 dark:bg-sky-500 dark:text-zinc-950 dark:hover:bg-sky-400 dark:hover:text-zinc-950"
          )}
        >
          {saved ? (
            <BookmarkCheck aria-hidden="true" className="size-4" />
          ) : (
            <Bookmark aria-hidden="true" className="size-4" />
          )}
        </button>
        <Link
          href={`/ai?api=${encodeURIComponent(api.slug)}`}
          aria-label={`Ask AI about ${api.name}`}
          title="Ask AI"
          className={cn(actionClasses, "text-sky-600 dark:text-sky-300")}
        >
          <Sparkles aria-hidden="true" className="size-4" />
        </Link>
      </div>

      {/* ------------------------------ Footer ------------------------------- */}
      <div className="flex items-start gap-2.5 px-0.5 pt-3">
        <ApiLogo
          name={api.name}
          logoUrl={api.logoUrl}
          className="mt-0.5 size-8 rounded-lg"
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold tracking-tight">
            {/* Stretched link: the whole card opens the API page. */}
            <Link
              href={`/api/${api.slug}`}
              className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-sky-500 focus-visible:after:ring-offset-4 focus-visible:after:ring-offset-background"
            >
              {api.name}
            </Link>
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {api.tagline}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <PricingBadge pricing={api.pricing} />
          <span
            className="flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums"
            title={`${saves.toLocaleString("en")} saves`}
          >
            <Bookmark aria-hidden="true" className="size-3" />
            {compact.format(saves)}
            <span className="sr-only">saves</span>
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}
    </article>
  )
}
