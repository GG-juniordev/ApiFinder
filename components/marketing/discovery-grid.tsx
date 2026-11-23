"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  BrainCircuit,
  CreditCard,
  Database,
  KeyRound,
  LayoutGrid,
  MapPin,
  MessageSquare,
  Music,
  Search,
  SearchX,
  Terminal,
  type LucideIcon,
} from "lucide-react"

import { ApiLogo } from "@/components/marketing/api-logo"
import {
  apiCatalog,
  methodStyles,
  type ApiEntry,
} from "@/lib/marketing/api-catalog"
import { cn } from "@/lib/utils"

const categoryIcons: Record<string, LucideIcon> = {
  All: LayoutGrid,
  Payments: CreditCard,
  AI: BrainCircuit,
  Database: Database,
  Messaging: MessageSquare,
  Auth: KeyRound,
  Maps: MapPin,
  DevTools: Terminal,
  Search: Search,
  Media: Music,
}

const categories = [
  "All",
  ...Array.from(new Set(apiCatalog.map((api) => api.category))),
]

function countFor(category: string) {
  return category === "All"
    ? apiCatalog.length
    : apiCatalog.filter((api) => api.category === category).length
}

/** Cards beyond this index are hidden on phones to keep the page scannable. */
const MOBILE_LIMIT = 6

function ApiCard({ api, index }: { api: ApiEntry; index: number }) {
  return (
    <Link
      href={`/explore/${api.name.toLowerCase()}`}
      style={{ animationDelay: `${index * 40}ms` }}
      className={cn(
        index >= MOBILE_LIMIT && "max-sm:hidden",
        "group relative flex flex-col rounded-lg border border-zinc-800 bg-zinc-950 p-4 outline-none hover:border-zinc-700 hover:shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_28px_-12px_rgb(0_0_0/0.18)] focus-visible:ring-2 focus-visible:ring-sky-500 motion-safe:animate-in motion-safe:transition-[border-color,box-shadow,translate] motion-safe:duration-200 motion-safe:fill-mode-both motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:hover:-translate-y-0.5"
      )}
    >
      <div className="flex items-start gap-3">
        <ApiLogo api={api} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-sm font-semibold text-zinc-50">
            {api.name}
          </h3>
          <p className="text-xs text-zinc-400">{api.category}</p>
        </div>
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 text-zinc-500 transition-[translate,color] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-400"
        />
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-zinc-400">
        {api.description}
      </p>

      <div className="mt-3 flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/50 px-2 py-1.5 font-display text-[11px]">
        <span
          className={cn(
            "rounded px-1.5 py-px text-[10px] font-semibold",
            methodStyles[api.sample.method]
          )}
        >
          {api.sample.method}
        </span>
        <span className="truncate text-zinc-200">{api.sample.path}</span>
      </div>

      <ul className="mt-3 flex flex-wrap gap-1">
        {[api.protocol, api.auth, ...api.tags].map((tag) => (
          <li
            key={tag}
            className="rounded border border-zinc-800 px-1.5 py-0.5 text-[11px] text-zinc-400"
          >
            {tag}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between border-t border-zinc-800/60 pt-3 text-xs text-zinc-400">
        <span>
          <span className="font-display font-semibold text-zinc-100">
            {api.endpoints}
          </span>{" "}
          endpoints
        </span>
        {api.freeTier ? (
          <span className="rounded-full bg-sky-500/10 px-2 py-0.5 font-medium text-sky-300 ring-1 ring-sky-500/30">
            Free tier
          </span>
        ) : (
          <span>Paid</span>
        )}
      </div>
    </Link>
  )
}

export function DiscoveryGrid() {
  const [category, setCategory] = useState("All")
  const [query, setQuery] = useState("")

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return apiCatalog.filter((api) => {
      if (category !== "All" && api.category !== category) return false
      if (!q) return true
      return [
        api.name,
        api.category,
        api.description,
        api.protocol,
        api.auth,
        ...api.tags,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    })
  }, [category, query])

  return (
    <div>
      {/* Categories: Swiss hairline grid of filter tiles */}
      <div
        role="group"
        aria-label="Filter by category"
        className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-zinc-800 bg-zinc-800 sm:grid-cols-5 lg:grid-cols-10"
      >
        {categories.map((item) => {
          const Icon = categoryIcons[item] ?? LayoutGrid
          const selected = category === item
          return (
            <button
              key={item}
              type="button"
              aria-pressed={selected}
              onClick={() => setCategory(item)}
              className={cn(
                "group flex min-h-20 flex-col items-start justify-between gap-2 p-3 text-left transition-colors outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset",
                selected
                  ? "bg-sky-500/10 text-sky-200 shadow-[inset_0_-2px_0_var(--color-sky-500)]"
                  : "bg-zinc-950 text-zinc-300 hover:bg-zinc-900/50 hover:text-zinc-50"
              )}
            >
              <Icon
                aria-hidden="true"
                className={cn(
                  "size-4.5",
                  selected
                    ? "text-sky-400"
                    : "text-zinc-500 group-hover:text-sky-400"
                )}
              />
              <span className="flex w-full items-baseline justify-between gap-1 text-sm font-medium">
                {item}
                <span className="font-display text-[11px] text-zinc-400">
                  {countFor(item)}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {/* Local search + result count */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative flex items-center sm:w-80">
          <span className="sr-only">Filter APIs</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 size-4 text-zinc-500"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by name, tag, or auth…"
            className="h-11 w-full rounded-md border border-zinc-700 bg-zinc-950 pr-3 pl-9 text-base text-zinc-50 transition-[border-color,box-shadow] outline-none placeholder:text-zinc-400 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-500/20 sm:text-sm"
          />
        </label>
        <p aria-live="polite" className="font-display text-xs text-zinc-400">
          Showing {results.length} of {apiCatalog.length} featured APIs
        </p>
      </div>

      {/* Featured listings */}
      {results.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.map((api, i) => (
            <ApiCard key={api.name} api={api} index={i} />
          ))}
        </div>
      ) : (
        <div className="mt-6 flex flex-col items-center rounded-lg border border-dashed border-zinc-700 bg-zinc-900/50 px-6 py-16 text-center">
          <SearchX aria-hidden="true" className="size-6 text-zinc-500" />
          <p className="mt-3 text-sm font-medium text-zinc-100">
            No APIs match that search
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            Try a broader term or another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("")
              setCategory("All")
            }}
            className="mt-4 rounded-md px-2 py-1 text-sm font-medium text-sky-400 outline-none hover:text-sky-300 hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  )
}
