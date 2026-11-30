"use client"

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"

type AppChrome = {
  /** Navbar slid out of view (scrolling down). Sticky UI aligns to it. */
  navHidden: boolean
  setNavHidden: (hidden: boolean) => void
  /** ⌘K search palette. */
  searchOpen: boolean
  setSearchOpen: (open: boolean) => void
  openSearch: () => void
}

const AppChromeContext = createContext<AppChrome | null>(null)

/** Shared UI state for the (app) shell: navbar visibility and search. */
export function AppChromeProvider({ children }: { children: ReactNode }) {
  const [navHidden, setNavHidden] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const openSearch = useCallback(() => setSearchOpen(true), [])

  const value = useMemo(
    () => ({ navHidden, setNavHidden, searchOpen, setSearchOpen, openSearch }),
    [navHidden, searchOpen, openSearch]
  )

  return (
    <AppChromeContext.Provider value={value}>
      {children}
    </AppChromeContext.Provider>
  )
}

export function useAppChrome() {
  const ctx = useContext(AppChromeContext)
  if (!ctx)
    throw new Error("useAppChrome must be used inside AppChromeProvider")
  return ctx
}

/**
 * The chrome context when there is one (the app shell, or the public
 * catalog), else null: the marketing navbar works on pages without it.
 */
export function useOptionalAppChrome() {
  return useContext(AppChromeContext)
}
