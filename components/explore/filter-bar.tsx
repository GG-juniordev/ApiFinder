"use client"

import { useOptimistic, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Menu } from "@base-ui/react/menu"
import { motion } from "motion/react"
import {
  Bookmark,
  Check,
  ChevronDown,
  Clock,
  Flame,
  Gift,
  LayoutGrid,
  RotateCcw,
  Search,
  X,
  type LucideIcon,
} from "lucide-react"

import { useAppChrome } from "@/components/app/app-chrome"
import { ScrollRow } from "@/components/ui/scroll-row"
import {
  CATEGORIES,
  LANGUAGE_FILTERS,
  PRICING,
  PROTOCOLS,
  type Sort,
} from "@/lib/apis/constants"
import {
  DEFAULT_FILTERS,
  SEARCH_MAX_LENGTH,
  activeFilterCount,
  exploreHref,
  sanitizeSearch,
} from "@/lib/apis/filters"
import type { ExploreFilters } from "@/lib/apis/types"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

const SORT_TABS: { value: Sort; label: string; icon: LucideIcon }[] = [
  { value: "all", label: "All", icon: LayoutGrid },
  { value: "popular", label: "Popular", icon: Flame },
  { value: "recent", label: "Recent", icon: Clock },
  { value: "free", label: "Free", icon: Gift },
]

type Option<T extends string> = { label: string; value: T }

export function FilterBar({
  filters,
  categoryCounts,
  total,
}: {
  filters: ExploreFilters
  categoryCounts: Record<string, number>
  total: number
}) {
  const router = useRouter()
  const { navHidden } = useAppChrome()
  const [pending, startTransition] = useTransition()
  // Reflect clicks instantly while the server renders the new results.
  const [current, setCurrent] = useOptimistic(filters)

  function update(patch: Partial<ExploreFilters>) {
    const next = { ...current, ...patch }
    startTransition(() => {
      setCurrent(next)
      router.replace(exploreHref(next), { scroll: false })
    })
  }

  const activeCount = activeFilterCount(current)

  return (
    <div
      className={cn(
        "sticky z-40 -mx-4 border-b border-border/70 bg-background/85 px-4 backdrop-blur-xl backdrop-saturate-150 transition-[top] duration-300 ease-out sm:-mx-6 sm:px-6",
        navHidden ? "top-0" : "top-16"
      )}
    >
      {/* Pending progress line */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-x-0 bottom-0 h-px overflow-hidden transition-opacity duration-200",
          pending ? "opacity-100" : "opacity-0"
        )}
      >
        <div className="h-full w-1/3 bg-linear-to-r from-transparent via-sky-500 to-transparent motion-safe:animate-shimmer" />
      </div>

      {/* Row 1: sort + dropdown filters */}
      <div className="flex flex-wrap items-center gap-2 py-3">
        <div
          role="tablist"
          aria-label="Sort APIs"
          className="flex items-center rounded-xl border border-border bg-muted/50 p-1"
        >
          {SORT_TABS.map(({ value, label, icon: TabIcon }) => {
            const selected = current.sort === value
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => update({ sort: value })}
                className={cn(
                  "relative flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  selected
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="sort-pill"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    className="absolute inset-0 rounded-lg bg-background shadow-[0_1px_2px_rgb(0_0_0/0.12),0_0_0_1px_rgb(127_127_127/0.12)]"
                  />
                )}
                <TabIcon
                  aria-hidden="true"
                  className={cn(
                    "relative size-3.5",
                    selected && "text-sky-500"
                  )}
                />
                <span className="relative">{label}</span>
              </button>
            )
          })}
        </div>

        {/* Search (also the target of the home page's sitelinks SearchAction). */}
        <form
          role="search"
          action="/explore"
          onSubmit={(event) => {
            event.preventDefault()
            const value = new FormData(event.currentTarget).get("q")
            update({ q: sanitizeSearch(typeof value === "string" ? value : undefined) })
          }}
          className="relative order-last w-full sm:order-none sm:w-60"
        >
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            key={current.q ?? ""}
            name="q"
            type="search"
            defaultValue={current.q ?? ""}
            maxLength={SEARCH_MAX_LENGTH}
            placeholder="Search APIs"
            aria-label="Search APIs by name or use case"
            className="h-9 w-full rounded-lg border border-border bg-background pr-3 pl-8.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-500/30"
          />
        </form>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {current.q && (
            <button
              type="button"
              onClick={() => update({ q: null })}
              className="flex h-9 max-w-56 items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 text-sm font-medium text-sky-700 transition-colors outline-none hover:bg-sky-500/15 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300"
            >
              <Search aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">&ldquo;{current.q}&rdquo;</span>
              <X aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="sr-only">(clear search)</span>
            </button>
          )}
          {current.saved && (
            <button
              type="button"
              onClick={() => update({ saved: false })}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 text-sm font-medium text-sky-700 transition-colors outline-none hover:bg-sky-500/15 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300"
            >
              <Bookmark aria-hidden="true" className="size-3.5 fill-current" />
              Saved
              <X aria-hidden="true" className="size-3.5" />
              <span className="sr-only">(remove filter)</span>
            </button>
          )}

          <FilterMenu
            label="Language"
            value={current.language}
            options={LANGUAGE_FILTERS.map((l) => ({
              label: l.label,
              value: l.value,
            }))}
            onChange={(language) => update({ language })}
          />
          <FilterMenu
            label="Protocol"
            value={current.protocol}
            options={PROTOCOLS.map((p) => ({ label: p, value: p }))}
            onChange={(protocol) => update({ protocol })}
          />
          <FilterMenu
            label="Pricing"
            value={current.pricing}
            options={PRICING.map((p) => ({ label: p, value: p }))}
            onChange={(pricing) => update({ pricing })}
          />

          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => update({ ...DEFAULT_FILTERS, sort: current.sort })}
              className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              Reset
              <span className="flex size-5 items-center justify-center rounded-full bg-sky-500 text-[10px] font-semibold text-zinc-950 tabular-nums">
                {activeCount}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: categories */}
      <div className="pb-2">
        <ScrollRow label="Filter by category" className="gap-1.5 py-1">
          <CategoryPill
            label="All categories"
            count={total}
            selected={current.category === null}
            onClick={() => update({ category: null })}
          />
          {CATEGORIES.map((category) => (
            <CategoryPill
              key={category}
              label={category}
              count={categoryCounts[category] ?? 0}
              selected={current.category === category}
              onClick={() =>
                update({
                  category: current.category === category ? null : category,
                })
              }
            />
          ))}
        </ScrollRow>
      </div>
    </div>
  )
}

function CategoryPill({
  label,
  count,
  selected,
  onClick,
}: {
  label: string
  count: number
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium whitespace-nowrap transition-[background-color,border-color,color] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
        selected
          ? "border-sky-500/50 bg-sky-500/12 text-sky-700 dark:text-sky-300"
          : "border-border bg-background text-muted-foreground hover:border-foreground/20 hover:text-foreground"
      )}
    >
      {label}
      <span
        className={cn(
          "font-display text-[10px] tabular-nums",
          selected
            ? "text-sky-600 dark:text-sky-400"
            : "text-muted-foreground/80"
        )}
      >
        {count}
      </span>
    </button>
  )
}

const ANY = "__any"

function FilterMenu<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T | null
  options: Option<T>[]
  onChange: (value: T | null) => void
}) {
  const selectedLabel = options.find((o) => o.value === value)?.label

  return (
    <Menu.Root>
      <Menu.Trigger
        className={cn(
          "flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 data-popup-open:bg-muted",
          value
            ? "border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300"
            : "border-border bg-background text-foreground hover:bg-muted"
        )}
      >
        <span className={cn(!value && "text-muted-foreground")}>{label}</span>
        {selectedLabel && (
          <>
            <span aria-hidden="true" className="text-sky-500/60">
              ·
            </span>
            <span>{selectedLabel}</span>
          </>
        )}
        <ChevronDown aria-hidden="true" className="size-3.5 opacity-60" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={6}
          className="z-60"
        >
          <Menu.Popup
            className={cn(
              marketingFonts,
              "min-w-44 origin-(--transform-origin) rounded-xl border bg-popover p-1 font-text text-popover-foreground shadow-[0_20px_50px_-12px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            <Menu.RadioGroup
              value={value ?? ANY}
              onValueChange={(next) =>
                onChange(next === ANY ? null : (next as T))
              }
            >
              {[
                { label: `Any ${label.toLowerCase()}`, value: ANY },
                ...options,
              ].map((option) => (
                <Menu.RadioItem
                  key={option.value}
                  value={option.value}
                  className="flex h-9 cursor-pointer items-center gap-2 rounded-md pr-3 pl-2 text-sm outline-none select-none data-highlighted:bg-muted"
                >
                  <span className="flex size-4 items-center justify-center">
                    <Menu.RadioItemIndicator>
                      <Check
                        aria-hidden="true"
                        className="size-4 text-sky-500"
                      />
                    </Menu.RadioItemIndicator>
                  </span>
                  {option.label}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
