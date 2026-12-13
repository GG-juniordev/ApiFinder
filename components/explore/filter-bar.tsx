"use client"

import { useOptimistic, useTransition, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Menu } from "@base-ui/react/menu"
import { ArrowUpDown, Bookmark, Check, ChevronDown, X } from "lucide-react"

import { useAppChrome } from "@/components/app/app-chrome"
import { ExploreSearch } from "@/components/explore/explore-search"
import { ScrollRow } from "@/components/ui/scroll-row"
import {
  CATEGORIES,
  LANGUAGE_FILTERS,
  NEW_API_DAYS,
  PRICING,
  PROTOCOLS,
  type Sort,
} from "@/lib/apis/constants"
import { DEFAULT_FILTERS, activeFilterCount, exploreHref } from "@/lib/apis/filters"
import type { ExploreFilters } from "@/lib/apis/types"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

const SORT_OPTIONS: Option<Sort>[] = [
  { value: "all", label: "Featured" },
  { value: "popular", label: "Most popular" },
  { value: "recent", label: "Newest" },
  { value: "free", label: "Free only" },
]

type Option<T extends string> = { label: string; value: T }

/**
 * /explore controls, in two calm rows:
 *   1. the search (the main control, full width on its own) and a quiet
 *      toolbar of borderless menus: Language, Protocol, Pricing, Sort;
 *   2. category tabs (text + count, underlined when active), with a "New"
 *      tab after "All" (APIs added in the last NEW_API_DAYS days).
 * Only what's set gets color, and "Clear" only appears when something is.
 */
export function FilterBar({
  filters,
  categoryCounts,
  total,
  newCount = 0,
}: {
  filters: ExploreFilters
  categoryCounts: Record<string, number>
  total: number
  /** APIs added in the last NEW_API_DAYS days (the "New" tab). */
  newCount?: number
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

  // The search, the category and "New" have their own clear controls.
  const toolbarCount = activeFilterCount({ ...current, q: null, category: null, new: false })

  return (
    <div
      className={cn(
        // Opaque on phones: a blurred layer over a scrolling grid is the
        // costliest thing to paint on mobile GPUs. (`top` follows the navbar;
        // a transform would also shift the bar before it is stuck.)
        "sticky z-40 -mx-4 border-b border-border/70 bg-background px-4 transition-[top] duration-300 ease-out motion-reduce:transition-none sm:-mx-6 sm:px-6 md:bg-background/90 md:backdrop-blur-md",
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

      {/* Row 1: search + toolbar */}
      {/* Side by side only from lg: at tablet widths the toolbar would squeeze the field. */}
      <div className="flex flex-col gap-2 pt-3 pb-2 lg:flex-row lg:items-center lg:gap-4">
        <ExploreSearch
          value={current.q}
          onSearch={(q) => update({ q })}
          pending={pending && current.q !== filters.q}
          className="w-full lg:max-w-md lg:flex-1"
        />

        <div
          role="toolbar"
          aria-label="Filters and sorting"
          // Below lg the row scrolls sideways: fade the right edge so the
          // cut-off control reads as "more this way".
          className="-mx-1 flex scrollbar-none items-center gap-0.5 overflow-x-auto px-1 pr-8 max-lg:mask-[linear-gradient(to_right,black_calc(100%-3rem),transparent)] lg:ml-auto lg:overflow-visible lg:pr-1 [&::-webkit-scrollbar]:hidden"
        >
          {current.saved && (
            <button
              type="button"
              onClick={() => update({ saved: false })}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-sky-500/10 px-2.5 text-sm font-medium text-sky-700 transition-colors outline-none hover:bg-sky-500/15 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300"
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
            options={LANGUAGE_FILTERS.map((l) => ({ label: l.label, value: l.value }))}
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

          <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-border sm:mx-1.5" />

          <MenuButton
            label="Sort"
            icon={<ArrowUpDown aria-hidden="true" className="hidden size-3.5 opacity-70 sm:block" />}
            display={SORT_OPTIONS.find((o) => o.value === current.sort)?.label ?? "Featured"}
            active={current.sort !== "all"}
            value={current.sort}
            options={SORT_OPTIONS}
            // The sort menu has no "Any" option, so it's always a Sort.
            onChange={(sort) => update({ sort: sort as Sort })}
          />

          {toolbarCount > 0 && (
            <button
              type="button"
              onClick={() =>
                update({ ...DEFAULT_FILTERS, q: current.q, category: current.category, sort: current.sort })
              }
              className="ml-1 h-9 shrink-0 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Row 2: categories */}
      <ScrollRow label="Filter by category" className="gap-5">
        <CategoryTab
          label="All"
          count={total}
          selected={current.category === null && !current.new}
          onClick={() => update({ category: null, new: false })}
        />
        {/* "New" is a tab like the categories (they replace each other), so its
            count always matches the list it shows. */}
        {(newCount > 0 || current.new) && (
          <NewTab
            count={newCount}
            selected={current.new}
            onClick={() => update({ new: !current.new, category: null })}
          />
        )}
        {CATEGORIES.map((category) => (
          <CategoryTab
            key={category}
            label={category}
            count={categoryCounts[category] ?? 0}
            selected={current.category === category}
            onClick={() =>
              update({ category: current.category === category ? null : category, new: false })
            }
          />
        ))}
      </ScrollRow>
    </div>
  )
}

function CategoryTab({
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
        "relative flex h-10 shrink-0 items-center gap-1.5 text-[13px] whitespace-nowrap transition-colors outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-sky-500",
        selected ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {label}
      <span className={cn("text-[11px] tabular-nums", selected ? "text-sky-600 dark:text-sky-400" : "text-muted-foreground")}>
        {count}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-x-0 bottom-0 h-0.5 rounded-full transition-colors",
          selected ? "bg-sky-500" : "bg-transparent"
        )}
      />
    </button>
  )
}

/**
 * The "New" tab: a sky pill (with a live dot) so fresh APIs are one click
 * away, filled when selected. Sits between "All" and the categories.
 */
function NewTab({
  count,
  selected,
  onClick,
}: {
  count: number
  selected: boolean
  onClick: () => void
}) {
  return (
    <span className="flex h-10 shrink-0 items-center">
      <button
        type="button"
        aria-pressed={selected}
        onClick={onClick}
        title={`APIs added in the last ${NEW_API_DAYS} days`}
        className={cn(
          "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-1 focus-visible:ring-offset-background",
          selected
            ? "border-sky-500 bg-sky-500 text-zinc-950"
            : "border-sky-500/40 bg-sky-500/10 text-sky-700 hover:border-sky-500/60 hover:bg-sky-500/15 dark:text-sky-300"
        )}
      >
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full", selected ? "bg-zinc-950" : "bg-sky-500 dark:bg-sky-400")}
        />
        New
        <span className={cn("text-[11px] tabular-nums", selected ? "text-zinc-950/70" : "opacity-80")}>
          {count}
        </span>
      </button>
    </span>
  )
}

const ANY = "__any"

/** Borderless menu trigger; azure only when it holds a non-default choice. */
function MenuButton<T extends string>({
  label,
  icon,
  display,
  active,
  value,
  options,
  onChange,
}: {
  label: string
  icon?: ReactNode
  /** Text on the trigger. */
  display: string
  active: boolean
  value: string
  options: Option<T | typeof ANY>[]
  onChange: (value: T | typeof ANY) => void
}) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`${label}: ${display}`}
        className={cn(
          "flex h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 data-popup-open:bg-muted sm:gap-1.5 sm:px-2.5",
          active
            ? "bg-sky-500/10 font-medium text-sky-700 hover:bg-sky-500/15 dark:text-sky-300"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        {icon}
        {display}
        <ChevronDown aria-hidden="true" className="size-3.5 opacity-60" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6} className="z-60">
          <Menu.Popup
            className={cn(
              marketingFonts,
              "min-w-44 origin-(--transform-origin) rounded-xl border bg-popover p-1 font-text text-popover-foreground shadow-[0_20px_50px_-12px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            <Menu.RadioGroup value={value} onValueChange={(next) => onChange(next as T | typeof ANY)}>
              {options.map((option) => (
                <Menu.RadioItem
                  key={option.value}
                  value={option.value}
                  className="flex h-9 cursor-pointer items-center gap-2 rounded-md pr-3 pl-2 text-sm outline-none select-none data-highlighted:bg-muted"
                >
                  <span className="flex size-4 items-center justify-center">
                    <Menu.RadioItemIndicator>
                      <Check aria-hidden="true" className="size-4 text-sky-500" />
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

/** A filter menu: "Language" until something is picked, then "Python". */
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
  const selected = options.find((o) => o.value === value)?.label
  return (
    <MenuButton<T>
      label={label}
      display={selected ?? label}
      active={Boolean(value)}
      value={value ?? ANY}
      options={[{ label: `Any ${label.toLowerCase()}`, value: ANY }, ...options]}
      onChange={(next) => onChange(next === ANY ? null : (next as T))}
    />
  )
}
