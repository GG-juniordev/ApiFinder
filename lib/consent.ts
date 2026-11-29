import { useSyncExternalStore } from "react"

/**
 * Cookie consent, stored in a first-party cookie (`af_consent`, readable by
 * the server if it ever needs to gate a script) and mirrored to
 * localStorage. Essential cookies (the Supabase auth session) are always on;
 * analytics is opt-in. No analytics run today: call `hasAnalyticsConsent()`
 * before loading any.
 */

export type Consent = {
  v: 1
  essential: true
  analytics: boolean
  /** When the choice was made (ISO). */
  ts: string
}

const COOKIE = "af_consent"
const STORAGE_KEY = "af_consent"
const MAX_AGE = 60 * 60 * 24 * 365 // 1 year
const CHANGE_EVENT = "af:consent-change"
const OPEN_EVENT = "af:open-cookie-preferences"

function parse(raw: string | null | undefined): Consent | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<Consent>
    if (value?.v !== 1 || typeof value.analytics !== "boolean") return null
    return {
      v: 1,
      essential: true,
      analytics: value.analytics,
      ts: String(value.ts ?? ""),
    }
  } catch {
    return null
  }
}

function readCookie(): string | null {
  try {
    const match = document.cookie
      .split("; ")
      .find((part) => part.startsWith(`${COOKIE}=`))
    return match ? decodeURIComponent(match.slice(COOKIE.length + 1)) : null
  } catch {
    return null
  }
}

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

/** The stored choice, or null if the visitor hasn't chosen yet. */
export function readConsent(): Consent | null {
  if (typeof document === "undefined") return null
  return parse(readCookie()) ?? parse(readStorage())
}

export function saveConsent(choice: { analytics: boolean }) {
  const consent: Consent = {
    v: 1,
    essential: true,
    analytics: choice.analytics,
    ts: new Date().toISOString(),
  }
  const raw = JSON.stringify(consent)
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : ""
    document.cookie = `${COOKIE}=${encodeURIComponent(raw)}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`
  } catch {
    /* cookies blocked: localStorage below still remembers the choice */
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, raw)
  } catch {
    /* storage blocked */
  }
  cached = undefined
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function hasAnalyticsConsent() {
  return readConsent()?.analytics === true
}

/** Reopen the banner on its preferences view (e.g. from the footer). */
export function openCookiePreferences() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

export function onOpenCookiePreferences(listener: () => void) {
  window.addEventListener(OPEN_EVENT, listener)
  return () => window.removeEventListener(OPEN_EVENT, listener)
}

/* useSyncExternalStore needs a stable snapshot between changes. */
let cached: Consent | null | undefined

function getSnapshot() {
  if (cached === undefined) cached = readConsent()
  return cached
}

function subscribe(onChange: () => void) {
  const handler = () => {
    cached = undefined
    onChange()
  }
  window.addEventListener(CHANGE_EVENT, handler)
  window.addEventListener("storage", handler)
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler)
    window.removeEventListener("storage", handler)
  }
}

/**
 * The visitor's choice. `undefined` during SSR and hydration (unknown),
 * `null` once mounted when nothing is stored yet.
 */
export function useConsent(): Consent | null | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, () => undefined)
}
