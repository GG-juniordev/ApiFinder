"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Info,
  Terminal,
  WandSparkles,
} from "lucide-react"

import { CopyButton } from "@/components/api-detail/copy-button"
import { ManifestCode, ShellCode } from "@/components/api-detail/shell-code"
import { LANGUAGES, type Language } from "@/lib/apis/constants"
import { registryFor, shortPackageName } from "@/lib/apis/install-commands"
import type { ApiSdk } from "@/lib/apis/types"
import { cn } from "@/lib/utils"

/**
 * Reader preferences, reused on every API page: the language tab and, per
 * language, the package manager (npm vs pnpm, Gradle vs Maven...).
 */
const TAB_KEY = "apifinder:quickstart-tab"
const managerKey = (language: string) => `apifinder:quickstart-pm:${language}`
const CURL_TAB = "cURL"

/* Tiny external store over localStorage (shared by every QuickStart). */
const storeListeners = new Set<() => void>()
function subscribePreferences(listener: () => void) {
  storeListeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    storeListeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}
function readPreference(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function writePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage unavailable: the choice only lasts for this page */
  }
  storeListeners.forEach((listener) => listener())
}
/** Server render (and hydration) see `null`; the stored value follows. */
function useStoredPreference(key: string) {
  return useSyncExternalStore(
    subscribePreferences,
    () => readPreference(key),
    () => null
  )
}

type Tab =
  | { id: string; label: string; kind: "sdk"; sdk: ApiSdk }
  | { id: string; label: string; kind: "curl"; code: string }

function tabLabel(sdk: ApiSdk) {
  return sdk.language === "TypeScript" ? "Node.js" : sdk.language
}

function aiHref(slug: string, language?: string) {
  const params = new URLSearchParams({ api: slug })
  if (language && (LANGUAGES as readonly string[]).includes(language))
    params.set("lang", language as Language)
  return `/ai?${params}`
}

/** Arrow / Home / End target for a roving-tabindex group, or undefined. */
function rovingTarget(key: string, index: number, count: number) {
  const keys: Record<string, number> = {
    ArrowRight: (index + 1) % count,
    ArrowLeft: (index - 1 + count) % count,
    Home: 0,
    End: count - 1,
  }
  return keys[key]
}

export function QuickStart({
  apiName,
  apiSlug,
  sdks,
  curlExample,
  docsUrl,
}: {
  apiName: string
  apiSlug: string
  sdks: ApiSdk[]
  curlExample: string | null
  docsUrl: string
}) {
  const tabs: Tab[] = [
    ...sdks.map((sdk) => ({
      id: sdk.language,
      label: tabLabel(sdk),
      kind: "sdk" as const,
      sdk,
    })),
    ...(curlExample
      ? [
          {
            id: CURL_TAB,
            label: CURL_TAB,
            kind: "curl" as const,
            code: curlExample,
          },
        ]
      : []),
  ]

  // Server render (and hydration) use the first tab; the reader's preferred
  // language is applied right after, without a hydration mismatch.
  const preferred = useStoredPreference(TAB_KEY)
  const [chosen, setChosen] = useState<string | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const baseId = useId()
  const reduceMotion = useReducedMotion()

  const activeId =
    [chosen, preferred].find((id) => id && tabs.some((tab) => tab.id === id)) ??
    tabs[0]?.id

  // Keep the active tab visible in the scrollable strip (narrow screens),
  // scrolling only the strip, never the page.
  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const list = listRef.current
    const tab = tabRefs.current[tabs.findIndex((t) => t.id === activeId)]
    if (!list || !tab) return
    const left = tab.offsetLeft - list.offsetLeft
    const right = left + tab.offsetWidth
    if (left < list.scrollLeft || right > list.scrollLeft + list.clientWidth)
      list.scrollTo({
        left: Math.max(0, left - 16),
        behavior: reduceMotion ? "auto" : "smooth",
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tabs is derived from props each render; activeId captures what matters
  }, [activeId, reduceMotion])

  function select(id: string) {
    setChosen(id)
    writePreference(TAB_KEY, id)
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = rovingTarget(event.key, index, tabs.length)
    if (next === undefined) return
    event.preventDefault()
    select(tabs[next].id)
    tabRefs.current[next]?.focus()
  }

  if (tabs.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-border p-6 sm:flex-row sm:items-center">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <BookOpen aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">
            Setup guides live in the official docs
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            We haven&apos;t curated install snippets for {apiName} yet. The AI
            workspace can generate a client in your language.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <a
            href={docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            Open docs
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </a>
          <Link
            href={aiHref(apiSlug)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3 text-sm font-medium text-background transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <WandSparkles aria-hidden="true" className="size-3.5" />
            Generate
          </Link>
        </div>
      </div>
    )
  }

  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeId)
  )
  const active = tabs[activeIndex]

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {/* Tabs */}
      <div
        ref={listRef}
        role="tablist"
        aria-label="Language"
        className="flex scrollbar-none overflow-x-auto border-b border-border px-2"
      >
        {tabs.map((tab, index) => {
          const selected = index === activeIndex
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              id={`${baseId}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                "relative flex h-11 shrink-0 cursor-pointer items-center gap-1.5 px-3 text-sm whitespace-nowrap transition-colors outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset",
                selected
                  ? "font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.kind === "curl" && (
                <Terminal aria-hidden="true" className="size-3.5" />
              )}
              {tab.label}
              {selected && (
                <motion.span
                  layoutId={`${baseId}-indicator`}
                  aria-hidden="true"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 520, damping: 40 }
                  }
                  className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-sky-500"
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Panel */}
      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeIndex}`}
        className="p-4 sm:p-5"
      >
        {active.kind === "sdk" ? (
          <SdkPanel
            key={active.id}
            apiName={apiName}
            apiSlug={apiSlug}
            tab={active}
          />
        ) : (
          <CurlPanel apiSlug={apiSlug} code={active.code} />
        )}
      </div>
    </div>
  )
}

const KIND_BADGE: Record<ApiSdk["kind"], { text: string; className: string }> =
  {
    official: {
      text: "Official SDK",
      className:
        "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
    },
    community: {
      text: "Community library",
      className:
        "bg-zinc-500/10 text-zinc-700 ring-zinc-500/25 dark:text-zinc-300",
    },
    compatible: {
      text: "Compatible SDK",
      className: "bg-sky-500/10 text-sky-700 ring-sky-500/25 dark:text-sky-300",
    },
    http: {
      text: "HTTP client",
      className:
        "bg-zinc-500/10 text-zinc-700 ring-zinc-500/25 dark:text-zinc-300",
    },
  }

function sdkNote(apiName: string, label: string, sdk: ApiSdk) {
  const name = shortPackageName(sdk.package)
  switch (sdk.kind) {
    case "official":
      return `Published and maintained by ${apiName}.`
    case "community":
      return `Maintained by the community, not by ${apiName}.`
    case "compatible":
      return `${apiName} works with ${name}: point it at the ${apiName} endpoint and use your ${apiName} key.`
    case "http":
      return `No official ${label} SDK yet. ${apiName} is a plain HTTP API, so ${name} or any HTTP client works${
        sdk.language === "TypeScript" ? " (Node 18+ also ships fetch)" : ""
      }.`
  }
}

function SdkPanel({
  apiName,
  apiSlug,
  tab,
}: {
  apiName: string
  apiSlug: string
  tab: Extract<Tab, { kind: "sdk" }>
}) {
  const { sdk } = tab
  const storedManager = useStoredPreference(managerKey(sdk.language))
  const [chosen, setChosen] = useState<string | null>(null)
  const managerRefs = useRef<(HTMLButtonElement | null)[]>([])

  const installs = sdk.installs
  const activeManager =
    [chosen, storedManager].find(
      (manager) => manager && installs.some((i) => i.manager === manager)
    ) ?? installs[0].manager
  const activeIndex = Math.max(
    0,
    installs.findIndex((install) => install.manager === activeManager)
  )
  const install = installs[activeIndex]
  const multiline = install.command.includes("\n")
  const registry = installs.some((i) => i.kind !== "note")
    ? registryFor(sdk.language, sdk.package)
    : null
  const badge = KIND_BADGE[sdk.kind]

  function selectManager(manager: string) {
    setChosen(manager)
    writePreference(managerKey(sdk.language), manager)
  }

  function onManagerKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    const next = rovingTarget(event.key, index, installs.length)
    if (next === undefined) return
    event.preventDefault()
    selectManager(installs[next].manager)
    managerRefs.current[next]?.focus()
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-foreground">
            {install.kind === "manifest"
              ? `Add to ${install.file}`
              : install.kind === "note"
                ? "Get the SDK"
                : "Install"}
          </span>
          <span
            className={cn(
              "inline-flex h-5 items-center rounded-full px-2 text-[10px] font-semibold tracking-wide ring-1 ring-inset",
              badge.className
            )}
          >
            {sdk.label ?? badge.text}
          </span>
        </div>

        {installs.length > 1 ? (
          <div
            role="radiogroup"
            aria-label={`${tab.label} package manager`}
            className="-mx-1 flex max-w-full scrollbar-none overflow-x-auto px-1 py-0.5"
          >
            <div className="flex shrink-0 gap-0.5 rounded-lg bg-muted p-0.5 ring-1 ring-border ring-inset">
              {installs.map((option, index) => {
                const checked = index === activeIndex
                return (
                  <button
                    key={option.manager}
                    ref={(node) => {
                      managerRefs.current[index] = node
                    }}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    tabIndex={checked ? 0 : -1}
                    onClick={() => selectManager(option.manager)}
                    onKeyDown={(event) => onManagerKeyDown(event, index)}
                    className={cn(
                      "h-7 cursor-pointer rounded-md px-2.5 font-display text-[11px] whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                      checked
                        ? "bg-background font-semibold text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-border dark:bg-zinc-800 dark:ring-white/10"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {option.manager}
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <span className="font-display text-[11px] text-muted-foreground">
            {install.manager}
          </span>
        )}
      </div>

      <CodeSurface
        value={install.command}
        copyLabel={`Copy ${install.manager} ${
          install.kind === "manifest" ? "snippet" : "install command"
        }`}
        multiline={multiline}
      >
        {install.kind === "note" ? (
          <code className="text-zinc-200">{install.command}</code>
        ) : install.kind === "manifest" ? (
          <ManifestCode code={install.command} />
        ) : (
          <>
            <span aria-hidden="true" className="mr-3 text-zinc-500 select-none">
              $
            </span>
            <ShellCode code={install.command} />
          </>
        )}
      </CodeSurface>
      {install.hint && (
        <p className="mt-2 text-xs text-muted-foreground">{install.hint}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="flex min-w-0 items-start gap-1.5 text-xs text-muted-foreground">
          <Info aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          <span>
            {sdkNote(apiName, tab.label, sdk)}
            {registry && (
              <>
                {" "}
                <a
                  href={registry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 rounded-sm font-medium text-foreground underline-offset-2 transition-colors outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  View on {registry.name}
                  <ArrowUpRight aria-hidden="true" className="size-3" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </>
            )}
          </span>
        </p>
        <AiLink href={aiHref(apiSlug, sdk.language)}>
          Generate {tab.label} integration
        </AiLink>
      </div>
    </div>
  )
}

function CurlPanel({ apiSlug, code }: { apiSlug: string; code: string }) {
  return (
    <div>
      <p className="mb-2.5 text-xs font-medium text-foreground">
        Make your first request
      </p>
      <CodeSurface value={code} copyLabel="Copy cURL example" multiline>
        <ShellCode code={code} />
      </CodeSurface>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Info aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          Replace{" "}
          <code className="font-display text-[11px] text-amber-700 dark:text-amber-300">
            $VARIABLES
          </code>{" "}
          with your own credentials.
        </p>
        <AiLink href={aiHref(apiSlug)}>Turn this into code</AiLink>
      </div>
    </div>
  )
}

/** Always-dark code block with a copy button. */
function CodeSurface({
  value,
  copyLabel,
  multiline = false,
  children,
}: {
  value: string
  copyLabel: string
  multiline?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="relative rounded-xl border border-zinc-800 bg-zinc-950 dark:border-white/10 dark:bg-black/40">
      {/* Focusable so keyboard users can scroll long lines. */}
      <pre
        tabIndex={0}
        className={cn(
          "[scrollbar-width:thin] [scrollbar-color:rgb(255_255_255/0.15)_transparent] overflow-x-auto rounded-xl py-3 pr-14 pl-4 font-display text-[13px] leading-6 outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
          multiline && "max-h-80 overflow-y-auto"
        )}
      >
        {children}
      </pre>
      <div
        className={cn(
          "absolute right-2",
          multiline ? "top-2" : "top-1/2 -translate-y-1/2"
        )}
      >
        <CopyButton value={value} label={copyLabel} tone="onDark" />
      </div>
    </div>
  )
}

function AiLink({
  href,
  children,
}: {
  href: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-sky-700 transition-colors outline-none hover:text-sky-600 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-300 dark:hover:text-sky-200"
    >
      <WandSparkles aria-hidden="true" className="size-3.5" />
      {children}
      <ArrowRight
        aria-hidden="true"
        className="size-3 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
      />
    </Link>
  )
}
