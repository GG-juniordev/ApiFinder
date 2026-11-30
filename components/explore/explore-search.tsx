"use client"

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { useRouter } from "next/navigation"
import { ArrowUpRight, CornerDownLeft, Loader2, Search, X } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { prefetchSearchIndex } from "@/components/app/command-palette"
import { SEARCH_MAX_LENGTH, sanitizeSearch } from "@/lib/apis/filters"
import { buildSearchIndex, suggestApis } from "@/lib/apis/search"
import type { ApiSearchItem } from "@/lib/apis/types"
import { cn } from "@/lib/utils"

/** Pause after typing before the grid itself is filtered (server round trip). */
const LIVE_DELAY = 400
const MAX_SUGGESTIONS = 6

/**
 * The directory's main search (also the target of the home page's sitelinks
 * SearchAction, /explore?q=…).
 *
 * - Instant suggestions while typing, ranked in the browser from the same
 *   index as the ⌘K palette (fetched once, cached), so they appear with no
 *   network wait, even on a slow connection. ↑/↓ + Enter opens an API.
 * - The grid follows as you type (after a short pause); Enter applies at once.
 * - Esc closes the suggestions, then clears. Works as a plain GET form
 *   without JavaScript.
 */
export function ExploreSearch({
  value,
  onSearch,
  pending,
  className,
}: {
  /** The applied search (from the URL). */
  value: string | null
  onSearch: (q: string | null) => void
  /** The grid is re-rendering for a new search. */
  pending: boolean
  className?: string
}) {
  const router = useRouter()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(value ?? "")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [items, setItems] = useState<ApiSearchItem[] | null>(null)

  // Follow outside changes (the "×" chip, reset filters, back/forward), but
  // never overwrite what's being typed.
  useEffect(() => {
    if (document.activeElement !== inputRef.current) setText(value ?? "")
  }, [value])

  // Load the shared index the first time the field is used.
  function warm() {
    if (items) return
    void prefetchSearchIndex().then(setItems)
  }

  // Latest callback without restarting the timer when the parent re-renders.
  const onSearchRef = useRef(onSearch)
  useEffect(() => {
    onSearchRef.current = onSearch
  })

  // Live-filter the grid after a pause.
  useEffect(() => {
    const next = sanitizeSearch(text)
    if (next === (value ?? null)) return
    const id = setTimeout(() => onSearchRef.current(next), LIVE_DELAY)
    return () => clearTimeout(id)
  }, [text, value])

  const index = useMemo(() => (items ? buildSearchIndex(items) : null), [items])
  const query = text.trim()
  const suggestions = useMemo(
    () => (index && query ? suggestApis(index, query, MAX_SUGGESTIONS) : []),
    [index, query]
  )
  const showList = open && query.length > 0
  const activeItem = active >= 0 ? suggestions[active] : undefined

  function applyNow() {
    onSearch(sanitizeSearch(text))
    setOpen(false)
  }

  function openApi(item: ApiSearchItem) {
    setOpen(false)
    router.push(`/api/${item.slug}`)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, suggestions.length - 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActive((i) => Math.max(i - 1, -1))
    } else if (event.key === "Enter") {
      event.preventDefault()
      if (activeItem) openApi(activeItem)
      else applyNow()
    } else if (event.key === "Escape") {
      if (showList) setOpen(false)
      else if (text) {
        setText("")
        onSearch(null)
      }
    }
  }

  return (
    <form
      role="search"
      action="/explore"
      onSubmit={(event) => {
        event.preventDefault()
        applyNow()
      }}
      className={cn("relative", className)}
    >
      {pending ? (
        <Loader2
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 animate-spin text-sky-500"
        />
      ) : (
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
      )}
      <input
        ref={inputRef}
        name="q"
        type="text"
        role="combobox"
        aria-label="Search APIs by name, use case or category"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeItem ? `${listId}-${activeItem.slug}` : undefined}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        maxLength={SEARCH_MAX_LENGTH}
        placeholder="Search APIs…"
        value={text}
        onFocus={() => {
          warm()
          setOpen(true)
        }}
        onPointerEnter={warm}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          setText(event.target.value)
          setActive(-1)
          setOpen(true)
          warm()
        }}
        onKeyDown={onKeyDown}
        // 16px text on phones: iOS Safari zooms into smaller inputs.
        className="h-10 w-full rounded-lg border border-border bg-background pr-9 pl-8.5 text-base outline-none sm:h-9 sm:pr-8 sm:text-sm placeholder:text-muted-foreground focus-visible:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-500/30"
      />
      {text && (
        <button
          type="button"
          aria-label="Clear search"
          // Keep focus in the field (mousedown would blur it first).
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setText("")
            setActive(-1)
            onSearch(null)
            inputRef.current?.focus()
          }}
          className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 sm:right-1.5 sm:size-6 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      )}

      {showList && (
        <div
          className="absolute top-full right-0 left-0 z-50 mt-1.5 min-w-72 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-[0_16px_40px_-12px_rgb(0_0_0/0.3)]"
          // Clicks inside shouldn't blur the input before they register.
          onMouseDown={(event) => event.preventDefault()}
        >
          {index === null ? (
            <div className="space-y-2 p-3" aria-label="Loading suggestions">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-9 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : (
            <ul
              id={listId}
              role="listbox"
              aria-label="Suggested APIs"
              // Stays above the on-screen keyboard on phones.
              className="max-h-[min(22rem,45dvh)] overflow-y-auto overscroll-contain p-1.5"
            >
              {suggestions.length === 0 && (
                <li className="px-3 py-2.5 text-sm text-muted-foreground">
                  No API names match. Press Enter to search descriptions too.
                </li>
              )}
              {suggestions.map((item, i) => (
                <li
                  key={item.slug}
                  id={`${listId}-${item.slug}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerMove={() => setActive(i)}
                  onClick={() => openApi(item)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2",
                    i === active && "bg-muted"
                  )}
                >
                  <ApiLogo name={item.name} logoUrl={item.logoUrl} className="size-8" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{item.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.category} · {item.tagline}
                    </span>
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className={cn("size-3.5 shrink-0 text-muted-foreground", i !== active && "opacity-0")}
                  />
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={applyNow}
            className="flex w-full items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2.5 text-left text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:bg-muted"
          >
            <span className="truncate">
              Show all results for <span className="font-medium text-foreground">&ldquo;{query}&rdquo;</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <CornerDownLeft aria-hidden="true" className="size-3" />
              Enter
            </span>
          </button>
        </div>
      )}
    </form>
  )
}
