import { useSyncExternalStore } from "react"

/**
 * Cookie consent, stored in a first-party cookie (`af_consent`, readable by
 * the server if it ever needs to gate a script) and mirrored to
 * localStorage.
 *
 * - Essential (Supabase auth session, this choice): always on.
 * - Vercel Web Analytics: always on. It's cookieless (no device storage, no
 *   cross-site tracking, aggregated metrics only), so it needs no consent.
 * - Analytics = Google Analytics 4 (`_ga`, `_ga_*`): opt-in. Its script is
 *   only requested once `analytics` is true (components/legal/
 *   google-analytics.tsx), and withdrawing consent deletes its cookies.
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
  if (!choice.analytics) clearAnalyticsCookies()
  cached = undefined
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** Google Analytics cookies: `_ga`, `_ga_<container-id>`, legacy `_gid` / `_gat*`. */
const ANALYTICS_COOKIE = /^(_ga(_.+)?|_gid|_gat(_.+)?)$/

/**
 * Delete every Google Analytics cookie. GA writes them on the top-level
 * domain (`.apifinder.app`), so expire each name on the host and every
 * parent domain; a cookie only goes away when the Domain attribute matches.
 */
export function clearAnalyticsCookies() {
  if (typeof document === "undefined") return
  try {
    const names = document.cookie
      .split("; ")
      .map((part) => part.split("=")[0])
      .filter((name) => ANALYTICS_COOKIE.test(name))
    if (names.length === 0) return
    const labels = window.location.hostname.split(".")
    const domains: (string | null)[] = [null]
    for (let i = 0; i < labels.length - 1; i++) {
      const domain = labels.slice(i).join(".")
      domains.push(domain, `.${domain}`)
    }
    for (const name of names) {
      for (const domain of domains) {
        document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ""}`
      }
    }
  } catch {
    /* cookies blocked: nothing to clear */
  }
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
