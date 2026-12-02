"use client"

import type { CSSProperties, ReactNode } from "react"
import Link from "next/link"
import { Bookmark, BookmarkCheck, Sparkles, Star } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { ActionTooltip } from "@/components/explore/action-tooltip"
import { GetKeyAction } from "@/components/explore/get-key-action"
import { useSaveApi } from "@/hooks/use-save-api"
import { NEW_API_DAYS, type Pricing } from "@/lib/apis/constants"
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

/** Quiet pricing label for cards: a colored dot and muted text. */
const pricingDot: Record<Pricing, string> = {
  Free: "bg-emerald-500",
  Freemium: "bg-sky-500",
  Paid: "bg-zinc-400 dark:bg-zinc-500",
}

function PricingLabel({ pricing }: { pricing: Pricing }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", pricingDot[pricing])}
      />
      {pricing}
    </span>
  )
}

/**
 * Shared look for the card's action buttons (footer, always visible): quiet
 * icon buttons that sit above the card's stretched link. Dimmed at rest so
 * a grid of cards isn't a wall of icons; full strength while the card is
 * hovered or focused, and always on touch screens (no hover there).
 */
const cardActionBase =
  "relative z-10 flex h-8 items-center justify-center rounded-md text-muted-foreground opacity-60 transition-[color,background-color,opacity] duration-150 outline-none group-focus-within/card:opacity-100 group-hover/card:opacity-100 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 [@media(hover:none)]:opacity-100 [&_svg]:size-4"

/** Square icon button. */
export const cardActionClasses = `${cardActionBase} w-8`

/** Icon + count button (the save toggle, like a "★ Star 1.2K" button). */
const cardCountActionClasses = `${cardActionBase} gap-1.5 px-2 text-xs font-medium tabular-nums`

/** Added to a save button in its saved state (never dimmed). */
export const cardActionSavedClasses =
  "bg-sky-500/12 text-sky-600 opacity-100 hover:bg-sky-500/20 hover:text-sky-700 dark:text-sky-300 dark:hover:text-sky-200"

export type ApiCardData = Pick<
  Api,
  | "slug"
  | "name"
  | "tagline"
  | "logoUrl"
  | "protocol"
  | "languages"
  | "pricing"
  | "isFeatured"
  | "isSponsored"
>

/**
 * The API card, presentational: one bordered surface that opens the API page
 * (stretched link on the name). Header: logo, name (+ Featured star or the
 * Sponsored disclosure), protocol · languages. Then the tagline, and a footer
 * with pricing and a metadata slot (left) and always-visible actions
 * (right). `href: null` renders a non-navigating card (live previews).
 */
export function ApiCardView({
  api,
  index = 0,
  href = `/api/${api.slug}`,
  actions,
  meta,
  footnote,
  isNew = false,
}: {
  api: ApiCardData
  /** Position in the grid: staggers the entrance and eager-loads the first row. */
  index?: number
  href?: string | null
  /** Recently added to the catalog: shows a "New" badge after the name. */
  isNew?: boolean
  /** Action buttons, right end of the footer (use `cardActionClasses`). */
  actions?: ReactNode
  /** Footer, after the pricing (e.g. save count, "Saved 2d ago"). */
  meta?: ReactNode
  /** Under the card (e.g. an error). */
  footnote?: ReactNode
}) {
  const shownLanguages = api.languages.slice(0, 2)
  const extraLanguages = api.languages.length - shownLanguages.length

  return (
    <article
      // No content-visibility here: its paint containment clips the hover
      // lift and shadow at the article's edges.
      className="group/card motion-safe:animate-in motion-safe:duration-500 motion-safe:fill-mode-both motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
      style={
        { animationDelay: `${Math.min(index, 14) * 35}ms` } as CSSProperties
      }
    >
      <div
        className={cn(
          "relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card",
          "transition-[border-color,box-shadow,translate] duration-200 ease-out",
          // Hover is read from the article (which never moves), so the lift
          // can't push the card out from under the pointer and flicker.
          "group-hover/card:border-foreground/20 group-hover/card:shadow-[0_10px_28px_-16px_rgb(0_0_0/0.35)] motion-safe:group-hover/card:-translate-y-0.5",
          "motion-reduce:transition-none"
        )}
      >
        <div className="flex flex-1 flex-col p-5 pb-4">
          {/* ------------------------------ Header ------------------------------ */}
          <div className="flex items-start gap-3.5">
            {/* Keyed by URL so a new URL retries after a failed one */}
            <ApiLogo
              key={api.logoUrl ?? "none"}
              name={api.name || "?"}
              logoUrl={api.logoUrl}
              priority={index < 8}
              className="size-11 rounded-xl"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="min-w-0 truncate text-[15px] leading-6 font-semibold tracking-tight">
                  {href ? (
                    // Stretched link: the whole card opens the API page.
                    <Link
                      href={href}
                      // Inset ring: the card clips overflow (rounded footer band).
                      className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-sky-500 focus-visible:after:ring-inset"
                    >
                      {api.name}
                    </Link>
                  ) : (
                    api.name || (
                      <span className="text-muted-foreground">API name</span>
                    )
                  )}
                </h3>
                {/* Paid placement is always disclosed; it takes precedence over Featured. */}
                {api.isSponsored ? (
                  <span className="shrink-0 rounded border border-border px-1 text-[10px] leading-4 font-medium tracking-wide text-muted-foreground uppercase">
                    Sponsored
                  </span>
                ) : (
                  api.isFeatured && (
                    <span title="Featured" className="flex shrink-0">
                      <Star
                        aria-hidden="true"
                        className="size-3.5 fill-amber-400 text-amber-400"
                      />
                      <span className="sr-only">Featured</span>
                    </span>
                  )
                )}
                {isNew && (
                  <span
                    title={`Added in the last ${NEW_API_DAYS} days`}
                    className="shrink-0 rounded-full bg-sky-500/12 px-1.5 text-[10px] leading-4 font-semibold tracking-wide text-sky-700 uppercase ring-1 ring-sky-500/25 ring-inset dark:text-sky-300"
                  >
                    New
                  </span>
                )}
              </div>
              <p className="truncate text-xs leading-5 text-muted-foreground">
                <span className="text-foreground/70">{api.protocol}</span>
                {shownLanguages.length > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="px-1.5 text-muted-foreground/50"
                    >
                      ·
                    </span>
                    {shownLanguages.join(", ")}
                    {extraLanguages > 0 && ` +${extraLanguages}`}
                  </>
                )}
              </p>
            </div>
          </div>

          {/* ------------------------------ Tagline ----------------------------- */}
          {/* Two lines reserved, so the footers line up across a row. */}
          <p className="mt-3.5 line-clamp-2 min-h-10 text-sm leading-5 text-foreground/70">
            {api.tagline || (href ? "" : "A one-line tagline")}
          </p>
        </div>

        {/* ---------------------- Footer (full-width band) --------------------- */}
        <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/30 py-2 pr-3.5 pl-5">
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <PricingLabel pricing={api.pricing} />
            {meta && (
              <>
                <span aria-hidden="true" className="text-muted-foreground/50">
                  ·
                </span>
                <span className="min-w-0 truncate">{meta}</span>
              </>
            )}
          </div>
          {actions && (
            <div className="flex shrink-0 items-center gap-0.5">{actions}</div>
          )}
        </div>
      </div>

      {footnote}
    </article>
  )
}

export function ApiCard({
  api,
  initiallySaved,
  index = 0,
  isNew = false,
}: {
  api: Api
  initiallySaved: boolean
  /** Position in the grid: staggers the entrance and eager-loads the first row. */
  index?: number
  /** Added within NEW_API_DAYS (decided on the server). */
  isNew?: boolean
}) {
  const { saved, saves, error, pending, toggleSave } = useSaveApi({
    apiId: api.id,
    initiallySaved,
    initialSaves: api.popularityScore,
  })

  return (
    <ApiCardView
      api={api}
      index={index}
      isNew={isNew}
      actions={
        <>
          <ActionTooltip
            label={`${saved ? "Saved" : "Save"} · ${saves.toLocaleString("en")} saves`}
          >
            <button
              type="button"
              onClick={toggleSave}
              disabled={pending}
              aria-pressed={saved}
              aria-label={`${saved ? `Remove ${api.name} from saved` : `Save ${api.name}`} (${saves.toLocaleString("en")} saves)`}
              className={cn(
                cardCountActionClasses,
                saved && cardActionSavedClasses
              )}
            >
              {saved ? (
                <BookmarkCheck aria-hidden="true" />
              ) : (
                <Bookmark aria-hidden="true" />
              )}
              {compact.format(saves)}
            </button>
          </ActionTooltip>
          <ActionTooltip label="Ask AI about this API">
            <Link
              href={`/ai?api=${encodeURIComponent(api.slug)}`}
              aria-label={`Ask AI about ${api.name}`}
              className={cn(
                cardActionClasses,
                "hover:text-sky-600 dark:hover:text-sky-300"
              )}
            >
              <Sparkles aria-hidden="true" />
            </Link>
          </ActionTooltip>
          <GetKeyAction
            name={api.name}
            authType={api.authType}
            url={api.apiKeyUrl}
            className={cardActionClasses}
          />
        </>
      }
      footnote={
        error && (
          <p role="alert" className="mt-2 text-xs text-destructive">
            {error}
          </p>
        )
      }
    />
  )
}
