"use client"

import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react"
import { useRouter } from "next/navigation"
import { Dialog } from "@base-ui/react/dialog"
import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  CornerDownLeft,
  Search,
  SearchX,
  Sparkles,
} from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { useAppChrome } from "@/components/app/app-chrome"
import { useModifierKey } from "@/hooks/use-modifier-key"
import { LANGUAGES } from "@/lib/apis/constants"
import { loadSavedApis, loadSearchIndex } from "@/lib/apis/actions"
import { buildSearchIndex, searchApis } from "@/lib/apis/search"
import type { ApiSearchItem } from "@/lib/apis/types"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

type QuickFilter = {
  id: string
  label: string
  /** Language this pill filters on, if any (to highlight it in results). */
  language?: string
  test: (item: ApiSearchItem) => boolean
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

const QUICK_FILTERS: QuickFilter[] = [
  { id: "ai", label: "AI", test: (i) => i.category === "AI & ML" },
  { id: "free", label: "Free", test: (i) => i.pricing === "Free" },
  {
    id: "python",
    label: "Python",
    test: (i) => i.languages.includes("Python"),
  },
  { id: "go", label: "Go", test: (i) => i.languages.includes("Go") },
  { id: "rust", label: "Rust", test: (i) => i.languages.includes("Rust") },
  { id: "cpp", label: "C++", test: (i) => i.languages.includes("C++") },
  { id: "graphql", label: "GraphQL", test: (i) => i.protocol === "GraphQL" },
  { id: "ws", label: "WebSocket", test: (i) => i.protocol === "WebSocket" },
]

/** Results shown before the user types anything. */
const SUGGESTED_COUNT = 8
/** Saved APIs listed first before typing. */
const SAVED_SHOWN = 6
/** Quick-filter id for "only my saved APIs". */
const SAVED_FILTER = "saved"

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  )
}

/**
 * The full index (~250 APIs) is fetched once, on demand: when the palette
 * opens, or earlier when the user hovers/focuses the search trigger.
 */
let indexRequest: Promise<ApiSearchItem[]> | null = null
export function prefetchSearchIndex() {
  indexRequest ??= loadSearchIndex().catch(() => {
    indexRequest = null // allow a retry on the next open
    return []
  })
  return indexRequest
}

export function CommandPalette() {
  const [items, setItems] = useState<ApiSearchItem[] | null>(null)
  /** The user's saved APIs (slugs, most recent first), refreshed on open. */
  const [savedSlugs, setSavedSlugs] = useState<string[]>([])
  const router = useRouter()
  const { searchOpen, setSearchOpen } = useAppChrome()
  const [query, setQuery] = useState("")
  const [quick, setQuick] = useState<Set<string>>(() => new Set())
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)
  const listId = useId()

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

  const results = useMemo(() => {
    let found = searchApis(index, query)
    for (const filter of QUICK_FILTERS) {
      if (quick.has(filter.id)) found = found.filter(filter.test)
    }
    if (quick.has(SAVED_FILTER))
      found = found.filter((item) => savedSet.has(item.slug))
    const browsing = !query.trim() && quick.size === 0
    if (!browsing) return found
    // Before typing: your saved APIs first, then popular ones.
    const bySlug = new Map((items ?? []).map((item) => [item.slug, item]))
    const saved = savedSlugs
      .map((slug) => bySlug.get(slug))
      .filter((item): item is ApiSearchItem => Boolean(item))
      .slice(0, SAVED_SHOWN)
    const popular = found
      .filter((item) => !savedSet.has(item.slug))
      .slice(0, SUGGESTED_COUNT)
    return [...saved, ...popular]
  }, [index, items, query, quick, savedSet, savedSlugs])

  const browsing = !query.trim() && quick.size === 0
  const savedShown = browsing
    ? results.filter((item) => savedSet.has(item.slug)).length
    : 0
  const mod = useModifierKey()

  // Languages the user is looking for: shown first and highlighted per row.
  const wantedLanguages = useMemo(() => {
    const wanted = new Set<string>()
    for (const token of query.toLowerCase().split(/\s+/).filter(Boolean)) {
      const alias = LANGUAGE_ALIASES[token]
      if (alias) wanted.add(alias)
      for (const language of LANGUAGES) {
        if (language.toLowerCase().startsWith(token)) wanted.add(language)
      }
    }
    for (const filter of QUICK_FILTERS) {
      if (filter.language && quick.has(filter.id)) wanted.add(filter.language)
    }
    return wanted
  }, [query, quick])

  const activeIndex = Math.min(active, Math.max(results.length - 1, 0))
  const activeItem = results[activeIndex]

  // Global shortcuts: ⌘K / Ctrl+K toggles, "/" opens when not typing.
  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setSearchOpen(!searchOpen)
      } else if (
        event.key === "/" &&
        !searchOpen &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [searchOpen, setSearchOpen])

  // Keep the highlighted row visible while navigating with the keyboard.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" })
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

  function toggleQuick(id: string) {
    setQuick((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    setActive(0)
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActive((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActive((i) =>
        results.length ? (i - 1 + results.length) % results.length : 0
      )
    } else if (event.key === "Enter" && activeItem) {
      event.preventDefault()
      if (event.metaKey || event.ctrlKey) askAi(activeItem)
      else openApi(activeItem)
    }
  }

  return (
    <Dialog.Root
      open={searchOpen}
      onOpenChange={setSearchOpen}
      onOpenChangeComplete={(open) => {
        if (!open) {
          setQuery("")
          setQuick(new Set())
          setActive(0)
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-70 bg-zinc-950/50 backdrop-blur-[3px] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          className={cn(
            marketingFonts,
            "fixed top-[10vh] left-1/2 z-70 flex max-h-[80vh] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-popover/90 font-text text-popover-foreground shadow-[0_30px_80px_-20px_rgb(0_0_0/0.5),0_0_0_1px_rgb(255_255_255/0.04)_inset] backdrop-blur-2xl outline-none",
            "transition-[opacity,scale,translate] duration-200 ease-out data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:-translate-y-2 data-starting-style:scale-[0.98] data-starting-style:opacity-0"
          )}
        >
          <Dialog.Title className="sr-only">Search APIs</Dialog.Title>
          <Dialog.Description className="sr-only">
            Type to search by name, category or language. Use the arrow keys to
            move, Enter to open, and Control or Command plus Enter to ask the
            AI.
          </Dialog.Description>

          {/* Query */}
          <div className="flex shrink-0 items-center gap-3 border-b border-border px-4">
            <Search
              aria-hidden="true"
              className="size-5 shrink-0 text-sky-500"
            />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              onKeyDown={onInputKeyDown}
              placeholder="Search APIs, categories, languages…"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                activeItem ? `${listId}-${activeItem.slug}` : undefined
              }
              autoComplete="off"
              spellCheck={false}
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            <Dialog.Close className="rounded-md border border-border px-1.5 py-0.5 font-display text-[11px] text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500">
              Esc
            </Dialog.Close>
          </div>

          {/* Quick filters */}
          <div
            role="group"
            aria-label="Quick filters"
            className="flex shrink-0 scrollbar-none gap-1.5 overflow-x-auto border-b border-border px-4 py-2.5"
          >
            {savedSlugs.length > 0 && (
              <button
                type="button"
                aria-pressed={quick.has(SAVED_FILTER)}
                onClick={() => toggleQuick(SAVED_FILTER)}
                className={cn(
                  "flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  quick.has(SAVED_FILTER)
                    ? "border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                    : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                )}
              >
                <BookmarkCheck aria-hidden="true" className="size-3.5" />
                Saved
                <span className="tabular-nums opacity-70">
                  {savedSlugs.length}
                </span>
              </button>
            )}
            {QUICK_FILTERS.map((filter) => {
              const on = quick.has(filter.id)
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleQuick(filter.id)}
                  className={cn(
                    "flex h-7 shrink-0 items-center rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    on
                      ? "border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                      : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                  )}
                >
                  {filter.label}
                </button>
              )
            })}
          </div>

          {/* Results */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            {!items ? (
              <div
                role="status"
                aria-label="Loading APIs"
                className="space-y-1 p-1"
              >
                {Array.from({ length: 6 }, (_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-xl px-2.5 py-2"
                  >
                    <div className="size-10 animate-pulse rounded-[22%] bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                      <div className="h-2.5 w-2/3 animate-pulse rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : results.length > 0 ? (
              <>
                <p className="px-2.5 pt-1 pb-1.5 font-display text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                  {browsing
                    ? savedShown > 0
                      ? "Your saved APIs"
                      : "Popular"
                    : `${results.length} results`}
                </p>
                <ul
                  ref={listRef}
                  id={listId}
                  role="listbox"
                  aria-label="APIs"
                  className="space-y-0.5"
                >
                  {results.map((item, i) => {
                    const selected = i === activeIndex
                    const saved = savedSet.has(item.slug)
                    return (
                      <Fragment key={item.slug}>
                        {browsing && savedShown > 0 && i === savedShown && (
                          <li
                            role="presentation"
                            className="px-2.5 pt-3 pb-1.5 font-display text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
                          >
                            Popular
                          </li>
                        )}
                        <li
                          id={`${listId}-${item.slug}`}
                          data-index={i}
                          role="option"
                          aria-selected={selected}
                          onMouseMove={() => i !== activeIndex && setActive(i)}
                          onClick={() => openApi(item)}
                          className={cn(
                            "group flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors",
                            selected && "bg-muted"
                          )}
                        >
                          <ApiLogo
                            name={item.name}
                            logoUrl={item.logoUrl}
                            className="size-10"
                            priority={i < SUGGESTED_COUNT}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-2">
                              <span className="truncate text-sm font-medium">
                                {item.name}
                              </span>
                              {saved && (
                                <BookmarkCheck
                                  aria-label="Saved"
                                  className="size-3.5 shrink-0 text-sky-500"
                                />
                              )}
                              <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
                                {item.category}
                              </span>
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {item.tagline}
                            </p>
                          </div>

                          <div className="hidden shrink-0 items-center gap-1 md:flex">
                            {[...item.languages]
                              .sort(
                                (a, b) =>
                                  Number(wantedLanguages.has(b)) -
                                  Number(wantedLanguages.has(a))
                              )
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
                              askAi(item)
                            }}
                            aria-label={`Ask AI about ${item.name}`}
                            className={cn(
                              "flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-medium text-sky-700 transition-[opacity,background-color] hover:bg-sky-500/15 dark:text-sky-300",
                              selected
                                ? "opacity-100"
                                : "opacity-0 group-hover:opacity-100"
                            )}
                          >
                            <Sparkles aria-hidden="true" className="size-3.5" />
                            Ask AI
                          </button>
                          <CornerDownLeft
                            aria-hidden="true"
                            className={cn(
                              "size-4 shrink-0 text-muted-foreground transition-opacity",
                              selected ? "opacity-100" : "opacity-0"
                            )}
                          />
                        </li>
                      </Fragment>
                    )
                  })}
                </ul>
              </>
            ) : (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <SearchX
                  aria-hidden="true"
                  className="size-6 text-muted-foreground"
                />
                <p className="mt-3 text-sm font-medium">No APIs found</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try another name, category or language.
                </p>
              </div>
            )}
          </div>

          {/* Keyboard hints */}
          <div className="hidden items-center gap-4 border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground sm:flex">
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

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1 font-display text-[10px]">
      {children}
    </kbd>
  )
}
