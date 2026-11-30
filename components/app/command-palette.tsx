"use client"

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import { Dialog } from "@base-ui/react/dialog"
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  ChevronRight,
  Brain,
  Cloud,
  CloudSun,
  CornerDownLeft,
  CreditCard,
  Database,
  Gamepad2,
  Image as ImageIcon,
  Landmark,
  ListChecks,
  Map as MapIcon,
  MessageSquare,
  Search,
  SearchX,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { useAppChrome } from "@/components/app/app-chrome"
import { useModifierKey } from "@/hooks/use-modifier-key"
import {
  CATEGORIES,
  LANGUAGES,
  PRICING,
  PROTOCOLS,
  type Category,
  type Language,
  type Pricing,
  type Protocol,
} from "@/lib/apis/constants"
import { loadSavedApis, loadSearchIndex } from "@/lib/apis/actions"
import { buildSearchIndex, searchApis } from "@/lib/apis/search"
import type { ApiSearchItem } from "@/lib/apis/types"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

// -----------------------------------------------------------------------------
// Data
// -----------------------------------------------------------------------------

const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  "AI & ML": Brain,
  Payments: CreditCard,
  Finance: Landmark,
  "Maps & Geo": MapIcon,
  "Cloud & DevTools": Cloud,
  Communication: MessageSquare,
  Media: ImageIcon,
  Social: Users,
  "Weather & Science": CloudSun,
  "Security & Auth": ShieldCheck,
  "Data & Search": Database,
  Productivity: ListChecks,
  Gaming: Gamepad2,
}

/** Query aliases for languages ("js" → TypeScript, "cpp" → C++). */
const LANGUAGE_ALIASES: Record<string, string> = {
  js: "TypeScript",
  ts: "TypeScript",
  javascript: "TypeScript",
  node: "TypeScript",
  cpp: "C++",
  golang: "Go",
  csharp: "C#",
}

const POPULAR_SEARCHES = ["payments", "email", "auth", "maps", "sms", "storage", "weather", "search"]

/** Tiles in the Trending row (the index is ordered by popularity). */
const TRENDING_COUNT = 7

type Filters = {
  saved: boolean
  category: Category | null
  pricing: Pricing[]
  languages: Language[]
  protocols: Protocol[]
}

const NO_FILTERS: Filters = { saved: false, category: null, pricing: [], languages: [], protocols: [] }

function filterCount(f: Filters) {
  return Number(f.saved) + Number(Boolean(f.category)) + f.pricing.length + f.languages.length + f.protocols.length
}

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  )
}

/**
 * The full index (~250 APIs) is fetched once, on demand: when the palette
 * opens, or earlier when the user hovers/focuses a search field.
 */
let indexRequest: Promise<ApiSearchItem[]> | null = null
export function prefetchSearchIndex() {
  indexRequest ??= loadSearchIndex().catch(() => {
    indexRequest = null // allow a retry on the next open
    return []
  })
  return indexRequest
}

// -----------------------------------------------------------------------------
// Palette
// -----------------------------------------------------------------------------

/**
 * ⌘K search, Mobbin-style: a wide panel with the filters in a left rail
 * (Trending, Saved, Categories, Pricing, Language, Protocol) and, on the
 * right, a discovery view (trending logos, category cards, popular
 * searches) that turns into ranked results as soon as you type or filter.
 */
export function CommandPalette() {
  const [items, setItems] = useState<ApiSearchItem[] | null>(null)
  /** The user's saved APIs (slugs, most recent first), refreshed on open. */
  const [savedSlugs, setSavedSlugs] = useState<string[]>([])
  const router = useRouter()
  const { searchOpen, setSearchOpen } = useAppChrome()
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const mod = useModifierKey()

  const index = useMemo(() => buildSearchIndex(items ?? []), [items])

  // Load the index the first time search opens (instant if prefetched).
  useEffect(() => {
    if (!searchOpen || items) return
    let cancelled = false
    prefetchSearchIndex().then((loaded) => {
      if (!cancelled && loaded.length) setItems(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [searchOpen, items])

  // Saved APIs change while browsing the app: re-read them on every open.
  useEffect(() => {
    if (!searchOpen) return
    let cancelled = false
    loadSavedApis()
      .then((saved) => {
        if (!cancelled) setSavedSlugs(saved.map((api) => api.slug))
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [searchOpen])

  const savedSet = useMemo(() => new Set(savedSlugs), [savedSlugs])
  const activeFilters = filterCount(filters)
  const discover = !query.trim() && activeFilters === 0

  const results = useMemo(() => {
    let found = query.trim() ? searchApis(index, query) : (items ?? [])
    if (filters.saved) found = found.filter((i) => savedSet.has(i.slug))
    if (filters.category) found = found.filter((i) => i.category === filters.category)
    if (filters.pricing.length) found = found.filter((i) => filters.pricing.includes(i.pricing))
    if (filters.languages.length)
      found = found.filter((i) => filters.languages.some((l) => i.languages.includes(l)))
    if (filters.protocols.length) found = found.filter((i) => filters.protocols.includes(i.protocol))
    return found
  }, [index, items, query, filters, savedSet])

  /** Discovery: saved APIs first, then the most popular ones. */
  const trending = useMemo(() => {
    const all = items ?? []
    const bySlug = new Map(all.map((i) => [i.slug, i]))
    const saved = savedSlugs.map((s) => bySlug.get(s)).filter((i): i is ApiSearchItem => Boolean(i))
    const rest = all.filter((i) => !savedSet.has(i.slug))
    return [...saved, ...rest].slice(0, TRENDING_COUNT)
  }, [items, savedSlugs, savedSet])

  /** Per-category counts and their top logos (for the cards and the rail). */
  const categories = useMemo(() => {
    const all = items ?? []
    return CATEGORIES.map((category) => {
      const apis = all.filter((i) => i.category === category)
      return { category, count: apis.length }
    }).filter((c) => c.count > 0)
  }, [items])

  // Languages the user is looking for: shown first and highlighted per row.
  const wantedLanguages = useMemo(() => {
    const wanted = new Set<string>(filters.languages)
    for (const token of query.toLowerCase().split(/\s+/).filter(Boolean)) {
      const alias = LANGUAGE_ALIASES[token]
      if (alias) wanted.add(alias)
      for (const language of LANGUAGES) {
        if (language.toLowerCase().startsWith(token)) wanted.add(language)
      }
    }
    return wanted
  }, [query, filters.languages])

  // Keyboard targets: the trending tiles while discovering, else results.
  const navigable = discover ? trending : results
  const activeIndex = Math.min(active, Math.max(navigable.length - 1, 0))
  const activeItem = navigable[activeIndex]

  // Global shortcuts: ⌘K / Ctrl+K toggles, "/" opens when not typing.
  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setSearchOpen(!searchOpen)
      } else if (event.key === "/" && !searchOpen && !isTypingTarget(event.target)) {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [searchOpen, setSearchOpen])

  // Keep the highlighted item visible while navigating with the keyboard.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [activeIndex])

  const openApi = useCallback(
    (item: ApiSearchItem) => {
      setSearchOpen(false)
      router.push(`/api/${item.slug}`)
    },
    [router, setSearchOpen]
  )

  const askAi = useCallback(
    (item: ApiSearchItem) => {
      setSearchOpen(false)
      router.push(`/ai?api=${encodeURIComponent(item.slug)}`)
    },
    [router, setSearchOpen]
  )

  function updateFilters(patch: Partial<Filters>) {
    setFilters((f) => ({ ...f, ...patch }))
    setActive(0)
    inputRef.current?.focus()
  }

  function reset() {
    setFilters(NO_FILTERS)
    setQuery("")
    setActive(0)
    inputRef.current?.focus()
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const n = navigable.length
    if (event.key === "ArrowDown" || (discover && event.key === "ArrowRight" && !query)) {
      event.preventDefault()
      setActive((i) => (n ? (i + 1) % n : 0))
    } else if (event.key === "ArrowUp" || (discover && event.key === "ArrowLeft" && !query)) {
      event.preventDefault()
      setActive((i) => (n ? (i - 1 + n) % n : 0))
    } else if (event.key === "Enter" && activeItem) {
      event.preventDefault()
      if (event.metaKey || event.ctrlKey) askAi(activeItem)
      else openApi(activeItem)
    } else if (event.key === "Backspace" && !query && activeFilters > 0) {
      // Backspace in an empty field clears the filters.
      setFilters(NO_FILTERS)
    }
  }

  const rail = (
    <FilterRail
      filters={filters}
      discover={discover}
      savedCount={savedSlugs.length}
      categories={categories}
      onReset={reset}
      onChange={updateFilters}
    />
  )

  return (
    <Dialog.Root
      open={searchOpen}
      onOpenChange={setSearchOpen}
      onOpenChangeComplete={(open) => {
        if (!open) {
          setQuery("")
          setFilters(NO_FILTERS)
          setActive(0)
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-70 bg-zinc-950/55 backdrop-blur-[4px] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          className={cn(
            marketingFonts,
            "fixed top-[max(0.75rem,6dvh)] left-1/2 z-70 flex h-[min(42rem,88dvh)] w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 flex-col overflow-hidden rounded-[1.25rem] border border-border bg-popover font-text text-popover-foreground shadow-[0_40px_100px_-24px_rgb(0_0_0/0.55)] outline-none",
            "transition-[opacity,scale,translate] duration-200 ease-out data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:-translate-y-2 data-starting-style:scale-[0.98] data-starting-style:opacity-0"
          )}
        >
          <Dialog.Title className="sr-only">Search APIs</Dialog.Title>
          <Dialog.Description className="sr-only">
            Type to search, or filter from the side panel. Use the arrow keys to move, Enter to open,
            and Control or Command plus Enter to ask the AI.
          </Dialog.Description>

          {/* Query */}
          <div className="flex shrink-0 items-center gap-3 pt-3 pr-3 pb-2 pl-4 sm:pt-4 sm:pr-4 sm:pb-3 sm:pl-5">
            <Search aria-hidden="true" className="size-5 shrink-0 text-sky-500" />
            <input
              ref={inputRef}
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              onKeyDown={onInputKeyDown}
              placeholder="Search APIs…"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeItem ? `${listId}-${activeItem.slug}` : undefined}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              className="h-11 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground"
            />
            {activeFilters > 0 && (
              <button
                type="button"
                onClick={() => updateFilters(NO_FILTERS)}
                className="hidden h-7 shrink-0 items-center gap-1 rounded-full bg-sky-500/10 px-2.5 text-xs font-medium text-sky-700 transition-colors outline-none hover:bg-sky-500/15 focus-visible:ring-2 focus-visible:ring-sky-500 sm:flex dark:text-sky-300"
              >
                {activeFilters} filter{activeFilters === 1 ? "" : "s"}
                <X aria-hidden="true" className="size-3" />
                <span className="sr-only">(clear filters)</span>
              </button>
            )}
            <Dialog.Close
              aria-label="Close search"
              title="Close (Esc)"
              className="-mr-1 flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>

          {/* Phones: the filters as one scrollable row */}
          <MobileFilters filters={filters} savedCount={savedSlugs.length} onChange={updateFilters} />

          <div className="grid min-h-0 flex-1 md:grid-cols-[13.5rem_minmax(0,1fr)]">
            {/* Filters, on the side */}
            <nav
              aria-label="Filters"
              className="hidden min-h-0 scrollbar-none overflow-y-auto px-3 pt-1 pb-10 mask-[linear-gradient(to_bottom,black_88%,transparent)] md:block [&::-webkit-scrollbar]:hidden"
            >
              {rail}
            </nav>

            {/* Discovery or results */}
            <div ref={listRef} className="min-h-0 overflow-y-auto overscroll-contain px-3 pt-1 pb-4 [scrollbar-width:thin] md:pr-4 md:pl-1">
              {!items ? (
                <LoadingState />
              ) : discover ? (
                <DiscoverView
                  listId={listId}
                  trending={trending}
                  savedSet={savedSet}
                  activeIndex={activeIndex}
                  setActive={setActive}
                  categories={categories}
                  onOpen={openApi}
                  onCategory={(category) => updateFilters({ category })}
                  onSearch={(q) => {
                    setQuery(q)
                    setActive(0)
                    inputRef.current?.focus()
                  }}
                />
              ) : results.length > 0 ? (
                <ResultsList
                  listId={listId}
                  results={results}
                  filters={filters}
                  savedSet={savedSet}
                  wantedLanguages={wantedLanguages}
                  activeIndex={activeIndex}
                  setActive={setActive}
                  onOpen={openApi}
                  onAskAi={askAi}
                  onChange={updateFilters}
                />
              ) : (
                <div className="flex flex-col items-center px-6 py-16 text-center">
                  <SearchX aria-hidden="true" className="size-6 text-muted-foreground" />
                  <p className="mt-3 text-sm font-medium">No APIs found</p>
                  <p className="mt-1 text-sm text-muted-foreground">Try another word, or loosen the filters.</p>
                  <button
                    type="button"
                    onClick={reset}
                    className="mt-4 h-8 rounded-lg border border-border px-3 text-xs font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    Clear search and filters
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Keyboard hints */}
          <div className="hidden items-center gap-4 border-t border-border px-5 py-2.5 text-[11px] text-muted-foreground sm:flex">
            <span className="flex items-center gap-1">
              <Kbd>
                <ArrowUp className="size-3" />
              </Kbd>
              <Kbd>
                <ArrowDown className="size-3" />
              </Kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <Kbd>
                <CornerDownLeft className="size-3" />
              </Kbd>
              open
            </span>
            <span className="flex items-center gap-1">
              <Kbd>{mod}</Kbd>
              <Kbd>
                <CornerDownLeft className="size-3" />
              </Kbd>
              ask AI
            </span>
            <span className="ml-auto flex items-center gap-1">
              <Kbd>esc</Kbd>
              close
            </span>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// -----------------------------------------------------------------------------
// Filter rail (left side)
// -----------------------------------------------------------------------------

function RailItem({
  icon: Icon,
  label,
  count,
  selected,
  onClick,
}: {
  icon: LucideIcon
  label: string
  count?: number
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
        selected ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      )}
    >
      <Icon aria-hidden="true" className={cn("size-4 shrink-0", selected && "text-sky-500")} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined && <span className="text-[11px] text-muted-foreground tabular-nums">{count}</span>}
    </button>
  )
}

function RailHeading({ children }: { children: ReactNode }) {
  return <p className="px-2.5 pt-5 pb-1.5 text-xs font-medium text-muted-foreground">{children}</p>
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "h-7 shrink-0 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
        on
          ? "border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-300"
          : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}

function FilterRail({
  filters,
  discover,
  savedCount,
  categories,
  onReset,
  onChange,
}: {
  filters: Filters
  discover: boolean
  savedCount: number
  categories: { category: Category; count: number }[]
  onReset: () => void
  onChange: (patch: Partial<Filters>) => void
}) {
  return (
    <>
      <div className="space-y-0.5">
        <RailItem icon={TrendingUp} label="Trending" selected={discover} onClick={onReset} />
        {savedCount > 0 && (
          <RailItem
            icon={Bookmark}
            label="Saved"
            count={savedCount}
            selected={filters.saved}
            onClick={() => onChange({ saved: !filters.saved })}
          />
        )}
      </div>

      <RailHeading>Pricing</RailHeading>
      <div className="flex flex-wrap gap-1.5 px-1">
        {PRICING.map((p) => (
          <Pill key={p} on={filters.pricing.includes(p)} onClick={() => onChange({ pricing: toggle(filters.pricing, p) })}>
            {p}
          </Pill>
        ))}
      </div>

      <RailHeading>Categories</RailHeading>
      <div className="space-y-0.5">
        {categories.map(({ category, count }) => (
          <RailItem
            key={category}
            icon={CATEGORY_ICONS[category]}
            label={category}
            count={count}
            selected={filters.category === category}
            onClick={() => onChange({ category: filters.category === category ? null : category })}
          />
        ))}
      </div>

      <RailHeading>Language</RailHeading>
      <div className="flex flex-wrap gap-1.5 px-1">
        {LANGUAGES.map((l) => (
          <Pill key={l} on={filters.languages.includes(l)} onClick={() => onChange({ languages: toggle(filters.languages, l) })}>
            {l}
          </Pill>
        ))}
      </div>

      <RailHeading>Protocol</RailHeading>
      <div className="flex flex-wrap gap-1.5 px-1">
        {PROTOCOLS.map((p) => (
          <Pill key={p} on={filters.protocols.includes(p)} onClick={() => onChange({ protocols: toggle(filters.protocols, p) })}>
            {p}
          </Pill>
        ))}
      </div>
    </>
  )
}

/** Below md there's no room for the rail: the most-used filters in one row. */
function MobileFilters({
  filters,
  savedCount,
  onChange,
}: {
  filters: Filters
  savedCount: number
  onChange: (patch: Partial<Filters>) => void
}) {
  return (
    <div
      role="group"
      aria-label="Filters"
      className="flex shrink-0 scrollbar-none gap-1.5 overflow-x-auto pr-10 pb-3 pl-4 mask-[linear-gradient(to_right,black_calc(100%-2.5rem),transparent)] sm:pl-5 md:hidden [&::-webkit-scrollbar]:hidden"
    >
      {savedCount > 0 && (
        <Pill on={filters.saved} onClick={() => onChange({ saved: !filters.saved })}>
          Saved
        </Pill>
      )}
      {PRICING.map((p) => (
        <Pill key={p} on={filters.pricing.includes(p)} onClick={() => onChange({ pricing: toggle(filters.pricing, p) })}>
          {p}
        </Pill>
      ))}
      {(["AI & ML", "Payments", "Communication", "Security & Auth", "Maps & Geo"] as Category[]).map((c) => (
        <Pill
          key={c}
          on={filters.category === c}
          onClick={() => onChange({ category: filters.category === c ? null : c })}
        >
          {c}
        </Pill>
      ))}
      {(["TypeScript", "Python", "Go", "Rust"] as Language[]).map((l) => (
        <Pill key={l} on={filters.languages.includes(l)} onClick={() => onChange({ languages: toggle(filters.languages, l) })}>
          {l}
        </Pill>
      ))}
    </div>
  )
}

// -----------------------------------------------------------------------------
// Right side: discovery
// -----------------------------------------------------------------------------

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="px-1 pt-2 pb-2.5 text-sm font-medium text-muted-foreground">{children}</h3>
}

function DiscoverView({
  listId,
  trending,
  savedSet,
  activeIndex,
  setActive,
  categories,
  onOpen,
  onCategory,
  onSearch,
}: {
  listId: string
  trending: ApiSearchItem[]
  savedSet: Set<string>
  activeIndex: number
  setActive: (i: number) => void
  categories: { category: Category; count: number }[]
  onOpen: (item: ApiSearchItem) => void
  onCategory: (category: Category) => void
  onSearch: (q: string) => void
}) {
  const hasSaved = trending.some((t) => savedSet.has(t.slug))
  return (
    <div>
      <SectionTitle>{hasSaved ? "Saved & trending" : "Trending"}</SectionTitle>
      <div
        id={listId}
        role="listbox"
        aria-label="Trending APIs"
        // One swipeable row on phones, wrapping on wider screens. The padding
        // keeps the selection ring and saved badge from being clipped.
        className="-mx-1 flex scrollbar-none gap-3 overflow-x-auto px-2 pt-1.5 pb-1.5 max-sm:pr-10 max-sm:mask-[linear-gradient(to_right,black_calc(100%-2.5rem),transparent)] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        {trending.map((item, i) => {
          const selected = i === activeIndex
          return (
            <div
              key={item.slug}
              id={`${listId}-${item.slug}`}
              data-index={i}
              role="option"
              aria-selected={selected}
              title={item.tagline}
              onMouseMove={() => !selected && setActive(i)}
              onClick={() => onOpen(item)}
              className="group flex w-[4.75rem] shrink-0 cursor-pointer flex-col items-center gap-1.5"
            >
              <span
                className={cn(
                  "relative rounded-[1.35rem] p-0.5 transition-shadow",
                  selected ? "ring-2 ring-sky-500" : "ring-2 ring-transparent"
                )}
              >
                <ApiLogo name={item.name} logoUrl={item.logoUrl} priority className="size-[4.25rem] rounded-[1.2rem]" />
                {savedSet.has(item.slug) && (
                  <BookmarkCheck aria-label="Saved" className="absolute -top-1 -right-1 size-4 rounded-full bg-popover p-0.5 text-sky-500" />
                )}
              </span>
              <span
                className={cn(
                  "w-full truncate text-center text-xs",
                  selected ? "font-medium text-foreground" : "text-muted-foreground group-hover:text-foreground"
                )}
              >
                {item.name}
              </span>
            </div>
          )
        })}
      </div>

      <SectionTitle>Categories</SectionTitle>
      {/* A plain list: icon, name, count. No logos (cheap to render). */}
      <ul className="grid gap-x-4 px-1 sm:grid-cols-2">
        {categories.map(({ category, count }) => {
          const Icon = CATEGORY_ICONS[category]
          return (
            <li key={category}>
              <button
                type="button"
                onClick={() => onCategory(category)}
                className="group flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-hover:text-sky-500" />
                <span className="min-w-0 flex-1 truncate">{category}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
                <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 pointer-coarse:opacity-60" />
              </button>
            </li>
          )
        })}
      </ul>

      <SectionTitle>Popular searches</SectionTitle>
      <div className="flex flex-wrap gap-2 px-1">
        {POPULAR_SEARCHES.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onSearch(q)}
            className="h-9 rounded-full bg-muted/60 px-4 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Right side: results
// -----------------------------------------------------------------------------

function ResultsList({
  listId,
  results,
  filters,
  savedSet,
  wantedLanguages,
  activeIndex,
  setActive,
  onOpen,
  onAskAi,
  onChange,
}: {
  listId: string
  results: ApiSearchItem[]
  filters: Filters
  savedSet: Set<string>
  wantedLanguages: Set<string>
  activeIndex: number
  setActive: (i: number) => void
  onOpen: (item: ApiSearchItem) => void
  onAskAi: (item: ApiSearchItem) => void
  onChange: (patch: Partial<Filters>) => void
}) {
  // Active filters as removable chips above the results.
  const chips: { key: string; label: string; remove: () => void }[] = [
    ...(filters.saved ? [{ key: "saved", label: "Saved", remove: () => onChange({ saved: false }) }] : []),
    ...(filters.category
      ? [{ key: "cat", label: filters.category, remove: () => onChange({ category: null }) }]
      : []),
    ...filters.pricing.map((p) => ({ key: `p-${p}`, label: p, remove: () => onChange({ pricing: toggle(filters.pricing, p) }) })),
    ...filters.languages.map((l) => ({
      key: `l-${l}`,
      label: l,
      remove: () => onChange({ languages: toggle(filters.languages, l) }),
    })),
    ...filters.protocols.map((p) => ({
      key: `r-${p}`,
      label: p,
      remove: () => onChange({ protocols: toggle(filters.protocols, p) }),
    })),
  ]

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5 px-1 pt-2 pb-2.5">
        <p className="mr-1 text-sm font-medium text-muted-foreground tabular-nums">
          {results.length} {results.length === 1 ? "API" : "APIs"}
        </p>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.remove}
            className="flex h-6 items-center gap-1 rounded-full bg-sky-500/10 pr-1.5 pl-2.5 text-xs font-medium text-sky-700 transition-colors outline-none hover:bg-sky-500/15 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300"
          >
            {chip.label}
            <X aria-hidden="true" className="size-3" />
            <span className="sr-only">(remove filter)</span>
          </button>
        ))}
      </div>
      <ul id={listId} role="listbox" aria-label="APIs" className="space-y-0.5">
        {results.map((item, i) => {
          const selected = i === activeIndex
          return (
            <li
              key={item.slug}
              id={`${listId}-${item.slug}`}
              data-index={i}
              role="option"
              aria-selected={selected}
              onMouseMove={() => !selected && setActive(i)}
              onClick={() => onOpen(item)}
              className={cn(
                "group flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors",
                selected && "bg-muted"
              )}
            >
              <ApiLogo name={item.name} logoUrl={item.logoUrl} className="size-10" priority={i < 8} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">{item.name}</span>
                  {savedSet.has(item.slug) && <BookmarkCheck aria-label="Saved" className="size-3.5 shrink-0 text-sky-500" />}
                  <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{item.category}</span>
                </p>
                <p className="truncate text-xs text-muted-foreground">{item.tagline}</p>
              </div>

              <div className="hidden shrink-0 items-center gap-1 lg:flex">
                {[...item.languages]
                  .sort((a, b) => Number(wantedLanguages.has(b)) - Number(wantedLanguages.has(a)))
                  .slice(0, 3)
                  .map((lang) => (
                    <span
                      key={lang}
                      className={cn(
                        "rounded-md border px-1.5 py-0.5 font-display text-[10px]",
                        wantedLanguages.has(lang)
                          ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                          : "border-border text-muted-foreground"
                      )}
                    >
                      {lang}
                    </span>
                  ))}
              </div>

              <button
                type="button"
                tabIndex={-1}
                onClick={(event) => {
                  event.stopPropagation()
                  onAskAi(item)
                }}
                aria-label={`Ask AI about ${item.name}`}
                className={cn(
                  "flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-medium text-sky-700 transition-[opacity,background-color] hover:bg-sky-500/15 dark:text-sky-300",
                  selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                )}
              >
                <Sparkles aria-hidden="true" className="size-3.5" />
                Ask AI
              </button>
              <CornerDownLeft
                aria-hidden="true"
                className={cn("size-4 shrink-0 text-muted-foreground transition-opacity", selected ? "opacity-100" : "opacity-0")}
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function LoadingState() {
  return (
    <div role="status" aria-label="Loading APIs" className="px-1 pt-2">
      <div className="h-3.5 w-20 animate-pulse rounded bg-muted" />
      <div className="mt-3 flex flex-wrap gap-3">
        {Array.from({ length: TRENDING_COUNT }, (_, i) => (
          <div key={i} className="flex w-[4.75rem] flex-col items-center gap-2">
            <div className="size-[4.25rem] animate-pulse rounded-[1.2rem] bg-muted" />
            <div className="h-2.5 w-12 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
      <div className="mt-6 h-3.5 w-24 animate-pulse rounded bg-muted" />
      <div className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-2">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-8 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1 font-display text-[10px]">
      {children}
    </kbd>
  )
}
