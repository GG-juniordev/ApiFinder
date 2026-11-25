"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Code2,
  Globe,
  Library,
  Loader2,
  Plus,
} from "lucide-react"

import { CodeBlock } from "@/components/ai/code-block"
import { WebApiLogo } from "@/components/ai/web-api-logo"
import { CopyButton } from "@/components/api-detail/copy-button"
import { ApiLogo } from "@/components/app/api-logo"
import { PricingBadge } from "@/components/explore/api-card"
import {
  TIER_LABELS,
  type EnrichedOption,
  type RecommendationOption,
  type Tier,
} from "@/lib/ai/schemas"
import type { Pricing } from "@/lib/apis/constants"
import { cn } from "@/lib/utils"

const TIER_PRICING: Record<Tier, Pricing> = {
  free: "Free",
  freemium: "Freemium",
  paid: "Paid",
}

const TIER_ACCENT: Record<Tier, string> = {
  free: "text-emerald-700 dark:text-emerald-300",
  freemium: "text-sky-700 dark:text-sky-300",
  paid: "text-zinc-600 dark:text-zinc-300",
}

/** While the tool input streams in, every field may still be missing. */
export type PartialOption = Partial<
  Omit<RecommendationOption, "install" | "snippet">
> & {
  install?: Partial<RecommendationOption["install"]>
  snippet?: Partial<RecommendationOption["snippet"]>
} & Partial<
    Pick<EnrichedOption, "source" | "slug" | "logoUrl" | "catalogPricing" | "label">
  >

export type AddToStack = (
  option: RecommendationOption,
  submitToCatalog: boolean
) => Promise<{ ok: boolean; error?: string }>

export function RecommendationCardSkeleton() {
  return (
    <div className="flex h-full flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="h-3 w-20 animate-pulse rounded bg-muted" />
      <div className="flex items-center gap-3">
        <div className="size-10 animate-pulse rounded-[22%] bg-muted" />
        <div className="h-4 w-28 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-3 w-full animate-pulse rounded bg-muted" />
      <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
      <div className="mt-auto h-8 w-full animate-pulse rounded-lg bg-muted" />
    </div>
  )
}

/**
 * A recommended API inside the chat: logo, In Catalog / External badge,
 * pricing, why it fits, install command, starter snippet and an
 * "Add to Project Stack" action.
 */
export function RecommendationCard({
  option,
  ready,
  inStack,
  onAdd,
}: {
  option: PartialOption
  /** False while the tool input is still streaming / being verified. */
  ready: boolean
  inStack: boolean
  onAdd?: AddToStack
}) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const tier = option.tier ?? "freemium"
  const name = option.name ?? ""
  const inCatalog = option.source === "catalog" && !!option.slug
  const pricing = option.catalogPricing ?? TIER_PRICING[tier]
  const install = option.install?.command
  const snippet = option.snippet?.code

  function add(submit: boolean) {
    if (!onAdd || !ready) return
    setError(null)
    startTransition(async () => {
      const result = await onAdd(option as RecommendationOption, submit)
      if (!result.ok) setError(result.error ?? "Couldn't add this API.")
    })
  }

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
      <p
        className={cn(
          "font-display text-[11px] font-semibold tracking-wide uppercase",
          TIER_ACCENT[tier]
        )}
      >
        {option.label ?? TIER_LABELS[tier]}
      </p>

      <div className="mt-2 flex items-start gap-3">
        {inCatalog ? (
          <ApiLogo name={name || "?"} logoUrl={option.logoUrl ?? null} className="size-10" />
        ) : (
          <WebApiLogo
            name={name || "?"}
            domain={option.domain}
            simpleIconsSlug={option.simpleIconsSlug}
            className="size-10"
          />
        )}
        <div className="min-w-0 flex-1">
          <h4 className="truncate font-display text-[15px] font-semibold tracking-tight">
            {name || <span className="text-muted-foreground">…</span>}
          </h4>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {ready &&
              (inCatalog ? (
                <span className="inline-flex h-5 items-center gap-1 rounded-full bg-sky-500/10 px-2 text-[10px] font-semibold tracking-wide text-sky-700 ring-1 ring-sky-500/25 ring-inset dark:text-sky-300">
                  <Library aria-hidden="true" className="size-3" />
                  In Catalog
                </span>
              ) : (
                <span className="inline-flex h-5 items-center gap-1 rounded-full bg-violet-500/10 px-2 text-[10px] font-semibold tracking-wide text-violet-700 ring-1 ring-violet-500/25 ring-inset dark:text-violet-300">
                  <Globe aria-hidden="true" className="size-3" />
                  External API
                </span>
              ))}
            <PricingBadge pricing={pricing} />
          </div>
        </div>
      </div>

      {option.whyItFits && (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {option.whyItFits}
        </p>
      )}
      {option.pricingSummary && (
        <p className="mt-2 text-xs text-foreground/80">
          <span className="font-semibold">Pricing:</span> {option.pricingSummary}
        </p>
      )}

      {install && (
        <div className="mt-3 flex items-center gap-1 rounded-lg bg-zinc-950 py-1 pr-1 pl-3 ring-1 ring-white/10">
          <code className="min-w-0 flex-1 truncate font-display text-xs text-zinc-100">
            <span className="text-sky-400 select-none">$ </span>
            {install}
          </code>
          <CopyButton value={install} label="Copy install command" tone="onDark" />
        </div>
      )}

      {snippet && (
        <details className="group/snippet mt-2">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md py-1 text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 [&::-webkit-details-marker]:hidden">
            <Code2 aria-hidden="true" className="size-3.5" />
            <span className="group-open/snippet:hidden">Show starter snippet</span>
            <span className="hidden group-open/snippet:inline">Hide starter snippet</span>
          </summary>
          <CodeBlock code={snippet} language={option.snippet?.language} className="mb-0" />
        </details>
      )}

      <div className="mt-auto flex flex-col gap-2 pt-4">
        <div className="flex items-center gap-3 text-xs">
          {inCatalog && option.slug && (
            <Link
              href={`/api/${option.slug}`}
              className="inline-flex items-center gap-1 font-medium text-sky-700 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300"
            >
              <BookOpen aria-hidden="true" className="size-3.5" />
              View in catalog
            </Link>
          )}
          {option.docsUrl && (
            <a
              href={option.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              Official docs
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </a>
          )}
        </div>

        {onAdd && (
          <button
            type="button"
            disabled={!ready || pending || inStack}
            onClick={() => add(!inCatalog)}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed",
              inStack
                ? "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/25 ring-inset dark:text-emerald-300"
                : "bg-sky-500 text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] hover:bg-sky-400 disabled:opacity-60"
            )}
          >
            {pending ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : inStack ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <Plus aria-hidden="true" className="size-4" />
            )}
            {inStack
              ? "In your stack"
              : inCatalog
                ? "Add to Project Stack"
                : "Add to Catalog & Project"}
          </button>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </article>
  )
}
