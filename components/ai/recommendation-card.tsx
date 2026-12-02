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
  X,
} from "lucide-react"

import { CodeBlock } from "@/components/ai/code-block"
import { WebApiLogo } from "@/components/ai/web-api-logo"
import { CopyButton } from "@/components/api-detail/copy-button"
import { ApiLogo } from "@/components/app/api-logo"
import {
  TIER_LABELS,
  type EnrichedOption,
  type RecommendationOption,
  type Tier,
} from "@/lib/ai/schemas"
import { cn } from "@/lib/utils"

const TIER_ACCENT: Record<Tier, string> = {
  free: "text-emerald-700 dark:text-emerald-300",
  freemium: "text-sky-700 dark:text-sky-300",
  paid: "text-zinc-600 dark:text-zinc-300",
}

const usd = new Intl.NumberFormat("en", { maximumFractionDigits: 0 })

/** Generic HTTP clients the model falls back to when an API has no SDK. */
const HTTP_CLIENTS = new Set([
  "requests",
  "httpx",
  "aiohttp",
  "urllib3",
  "axios",
  "node-fetch",
  "got",
  "ky",
  "undici",
  "superagent",
  "reqwest",
  "github.com/go-resty/resty/v2",
  "resty",
  "com.squareup.okhttp3:okhttp",
  "okhttp",
  "guzzlehttp/guzzle",
  "faraday",
  "httparty",
  "restsharp",
  "cpr",
  "alamofire",
])
/** Install verbs and package managers, skipped when reading package names. */
const COMMAND_WORDS = new Set([
  "npm",
  "pnpm",
  "yarn",
  "bun",
  "pip",
  "pip3",
  "uv",
  "poetry",
  "cargo",
  "go",
  "composer",
  "gem",
  "bundle",
  "dotnet",
  "install",
  "i",
  "add",
  "get",
  "require",
  "package",
])

/** True when the command only installs a generic HTTP client (no official SDK). */
function installsOnlyHttpClient(command: string) {
  const packages = command
    .trim()
    .split(/\s+/)
    .filter(
      (token) =>
        !token.startsWith("-") && !COMMAND_WORDS.has(token.toLowerCase())
    )
  return (
    packages.length > 0 &&
    packages.every((p) => HTTP_CLIENTS.has(p.toLowerCase()))
  )
}

/**
 * The model's monthly estimate for an early-stage app: "$0", "≈ $25", or
 * "Usage-based" when it can't be estimated (null). Undefined while streaming.
 */
function CostEstimate({ cost }: { cost: number | null | undefined }) {
  if (cost === undefined) return null
  return (
    <p className="mt-3 flex items-baseline gap-1.5">
      {cost === null ? (
        <span className="font-display text-lg font-semibold tracking-tight">
          Usage-based
        </span>
      ) : (
        <>
          {cost > 0 && (
            <span
              aria-label="about"
              className="self-center font-sans text-sm text-muted-foreground"
            >
              ≈
            </span>
          )}
          <span className="font-display text-2xl font-semibold tracking-tight tabular-nums">
            ${usd.format(cost)}
          </span>
          <span className="text-xs text-muted-foreground">/mo est.</span>
        </>
      )}
    </p>
  )
}

/** While the tool input streams in, every field may still be missing. */
export type PartialOption = Partial<
  Omit<RecommendationOption, "install" | "snippet">
> & {
  install?: Partial<RecommendationOption["install"]>
  snippet?: Partial<RecommendationOption["snippet"]>
} & Partial<
    Pick<
      EnrichedOption,
      "source" | "slug" | "logoUrl" | "catalogPricing" | "label"
    >
  >

export type AddToStack = (
  option: RecommendationOption,
  submitToCatalog: boolean
) => Promise<{ ok: boolean; error?: string }>

export type RemoveFromStack = (
  name: string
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
 * A recommended API inside the chat: tier label, logo, In Catalog / External
 * badge, estimated monthly cost, why it fits, install command, starter
 * snippet and an "Add to stack" action.
 */
export function RecommendationCard({
  option,
  ready,
  inStack,
  onAdd,
  onRemove,
  highlighted = false,
}: {
  option: PartialOption
  /** False while the tool input is still streaming / being verified. */
  ready: boolean
  inStack: boolean
  onAdd?: AddToStack
  onRemove?: RemoveFromStack
  /**
   * The set's pick to look at first (its first "Best Value" option): a sky
   * border and the only filled button. Decided by RecommendationSet so a set
   * never has two.
   */
  highlighted?: boolean
}) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const tier = option.tier ?? "freemium"
  const name = option.name ?? ""
  const inCatalog = option.source === "catalog" && !!option.slug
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

  function remove() {
    if (!onRemove || !name) return
    setError(null)
    startTransition(async () => {
      const result = await onRemove(name)
      if (!result.ok) setError(result.error ?? "Couldn't remove this API.")
    })
  }

  return (
    // Each direct child is one row of the set's grid (subgrid, 8 rows), so
    // cost, description, install and actions line up across the cards. A
    // missing section still renders an empty row to keep the count.
    <article
      className={cn(
        // grid-cols-1 = minmax(0, 1fr): without it the implicit column is
        // `auto` and grows to the widest unwrapped line (a long snippet URL),
        // spilling the card under its neighbour.
        "row-span-8 mb-3 grid min-w-0 grid-cols-1 grid-rows-subgrid rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2",
        highlighted && "border-sky-500/40 ring-1 ring-sky-500/20"
      )}
    >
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
          <ApiLogo
            name={name || "?"}
            logoUrl={option.logoUrl ?? null}
            className="size-10"
          />
        ) : (
          <WebApiLogo
            name={name || "?"}
            domain={option.domain}
            simpleIconsSlug={option.simpleIconsSlug}
            className="size-10"
          />
        )}
        <div className="min-w-0 flex-1">
          {/* Up to two lines: names like "API-Football (API-Sports)" stay readable. */}
          <h4
            title={name || undefined}
            className="line-clamp-2 font-display text-[15px] leading-snug font-semibold tracking-tight wrap-break-word"
          >
            {name || <span className="text-muted-foreground">…</span>}
          </h4>
          {/* Pricing lives in the cost block below (the tier label already
              says free / best value / premium), so only the source here. */}
          {ready && (
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {inCatalog ? (
                <span className="inline-flex h-5 items-center gap-1 rounded-full bg-sky-500/10 px-2 text-[10px] font-semibold tracking-wide text-sky-700 ring-1 ring-sky-500/25 ring-inset dark:text-sky-300">
                  <Library aria-hidden="true" className="size-3" />
                  In Catalog
                </span>
              ) : (
                <span
                  title="Not in our catalog yet. Adding it to your stack also sends it for review."
                  className="inline-flex h-5 items-center gap-1 rounded-full bg-violet-500/10 px-2 text-[10px] font-semibold tracking-wide text-violet-700 ring-1 ring-violet-500/25 ring-inset dark:text-violet-300"
                >
                  <Globe aria-hidden="true" className="size-3" />
                  External API
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div>
        <CostEstimate cost={option.estMonthlyCostUsd} />
      </div>
      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
        {option.pricingSummary}
      </p>

      <p className="mt-3 text-sm leading-relaxed text-foreground/80">
        {option.whyItFits}
      </p>

      <div className="mt-3">
        {install && (
          <div className="flex items-start gap-1 rounded-lg bg-zinc-950 py-1 pr-1 pl-3 ring-1 ring-white/10">
            {/* Wraps instead of truncating (the package name is the part to
              read), at spaces and after "/" rather than mid-word. */}
            <code className="min-w-0 flex-1 py-1 font-display text-xs leading-5 wrap-break-word text-zinc-100">
              <span className="text-sky-400 select-none">$ </span>
              {install.split("/").map((segment, i, all) => (
                <span key={i}>
                  {segment}
                  {i < all.length - 1 && (
                    <>
                      /<wbr />
                    </>
                  )}
                </span>
              ))}
            </code>
            <CopyButton
              value={install}
              label="Copy install command"
              tone="onDark"
            />
          </div>
        )}
        {install && ready && installsOnlyHttpClient(install) && (
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            No official SDK for this language · uses an HTTP client
          </p>
        )}
      </div>

      <div className="mt-2 min-w-0">
        {snippet && (
          <details className="group/snippet min-w-0">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md py-1 text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 [&::-webkit-details-marker]:hidden">
              <Code2 aria-hidden="true" className="size-3.5" />
              <span className="group-open/snippet:hidden">
                Show starter snippet
              </span>
              <span className="hidden group-open/snippet:inline">
                Hide starter snippet
              </span>
            </summary>
            <CodeBlock
              code={snippet}
              language={option.snippet?.language}
              className="mb-0"
            />
          </details>
        )}
      </div>

      <div className="flex flex-col gap-2 self-end pt-4">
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

        {inStack && onRemove ? (
          // Already added: the status, plus an obvious way to undo it.
          <div className="flex gap-2">
            <span
              role="status"
              className="inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-500/25 ring-inset dark:text-emerald-300"
            >
              <Check aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">In your stack</span>
            </span>
            <button
              type="button"
              disabled={pending}
              onClick={remove}
              aria-label={`Remove ${name} from your stack`}
              title="Remove from your stack"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <X aria-hidden="true" className="size-4" />
              )}
              Remove
            </button>
          </div>
        ) : (
          onAdd && (
            <button
              type="button"
              disabled={!ready || pending || inStack}
              onClick={() => add(!inCatalog)}
              // External APIs are also suggested for the catalog when added.
              title={
                !inCatalog
                  ? "Adds it to your stack and sends it to the catalog for review"
                  : undefined
              }
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed",
                inStack
                  ? "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/25 ring-inset dark:text-emerald-300"
                  : highlighted
                    ? "bg-sky-500 text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] hover:bg-sky-400 disabled:opacity-60"
                    : "border bg-background text-foreground hover:bg-muted disabled:opacity-60 [&_svg]:text-sky-500"
              )}
            >
              {pending ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : inStack ? (
                <Check aria-hidden="true" className="size-4" />
              ) : (
                <Plus aria-hidden="true" className="size-4" />
              )}
              {inStack ? "In your stack" : "Add to stack"}
            </button>
          )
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
