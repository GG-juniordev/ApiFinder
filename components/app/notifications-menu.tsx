"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Menu } from "@base-ui/react/menu"
import { ArrowRight, Bell, Check, Loader2, X } from "lucide-react"

import { relativeTime } from "@/components/account/plan-pill"
import { ApiLogo } from "@/components/app/api-logo"
import {
  openNotifications,
  refreshUnreadCount,
} from "@/lib/account/notification-actions"
import type { ReviewNotification } from "@/lib/account/notifications"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/** Don't re-check the badge more often than this when the tab regains focus. */
const REFRESH_MS = 60_000

/**
 * Navbar bell for submission reviews. The badge starts from the count the
 * layout rendered, re-checks when the tab regains focus, and clears when the
 * menu opens (which fetches the list fresh and marks everything read).
 */
export function NotificationsMenu({
  initialUnread,
  className,
}: {
  initialUnread: number
  className?: string
}) {
  const [unread, setUnread] = useState(initialUnread)
  const [items, setItems] = useState<ReviewNotification[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const lastCheck = useRef(0)

  useEffect(() => {
    lastCheck.current = Date.now()
    function onFocus() {
      if (document.visibilityState !== "visible") return
      if (Date.now() - lastCheck.current < REFRESH_MS) return
      lastCheck.current = Date.now()
      refreshUnreadCount()
        .then(setUnread)
        .catch(() => {})
    }
    window.addEventListener("focus", onFocus)
    document.addEventListener("visibilitychange", onFocus)
    return () => {
      window.removeEventListener("focus", onFocus)
      document.removeEventListener("visibilitychange", onFocus)
    }
  }, [])

  async function load() {
    setLoading(true)
    setFailed(false)
    try {
      const list = await openNotifications()
      setItems(list)
      setUnread(0)
      lastCheck.current = Date.now()
    } catch {
      // Keep what was shown before; with nothing to show, say it failed
      // (not "No notifications yet", which would be wrong).
      setItems((current) => current ?? [])
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  const label = unread > 0 ? `Notifications (${unread} unread)` : "Notifications"

  return (
    <Menu.Root
      onOpenChange={(open) => {
        if (open) void load()
      }}
    >
      <Menu.Trigger
        aria-label={label}
        title="Notifications"
        className={cn(
          "relative flex size-10 items-center md:size-9 justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 data-popup-open:bg-muted data-popup-open:text-foreground",
          className
        )}
      >
        <Bell aria-hidden="true" className="size-4" />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-500 px-1 text-[10px] leading-none font-semibold text-zinc-950 tabular-nums ring-2 ring-background"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={8} className="z-60">
          <Menu.Popup
            className={cn(
              marketingFonts,
              "w-[min(22rem,calc(100vw-1.5rem))] origin-(--transform-origin) rounded-xl border bg-popover font-text text-popover-foreground shadow-[0_20px_50px_-12px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            <div className="flex items-center justify-between border-b px-3.5 py-2.5">
              <p className="text-sm font-semibold tracking-tight">Notifications</p>
              {loading && (
                <Loader2 aria-hidden="true" className="size-3.5 animate-spin text-muted-foreground" />
              )}
            </div>

            {items === null ? (
              <div className="space-y-1 p-1.5" aria-busy="true">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="flex items-center gap-3 px-2 py-2.5">
                    <div className="size-8 rounded-full bg-muted" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-3/4 rounded bg-muted" />
                      <div className="h-3 w-1/2 rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : failed && items.length === 0 ? (
              <div role="alert" className="px-5 py-8 text-center">
                <p className="text-sm font-medium">Couldn&apos;t load notifications</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Check your connection and try again.
                </p>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="mt-3 inline-flex h-8 items-center rounded-md border border-border px-3 text-xs font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  Try again
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Bell aria-hidden="true" className="size-4" />
                </span>
                <p className="mt-3 text-sm font-medium">No notifications yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  You&apos;ll see here when an API you submitted is approved or declined.
                </p>
              </div>
            ) : (
              <div className="max-h-[min(26rem,60svh)] overflow-y-auto p-1.5">
                {items.map((n) => (
                  <NotificationRow key={n.id} notification={n} />
                ))}
              </div>
            )}

            <div className="border-t p-1.5">
              <Menu.LinkItem
                render={<Link href="/submit?tab=mine" />}
                className="flex h-8 items-center justify-between rounded-lg px-2 text-sm font-medium outline-none data-highlighted:bg-muted"
              >
                Your submissions
                <ArrowRight aria-hidden="true" className="size-4 text-muted-foreground" />
              </Menu.LinkItem>
            </div>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

function NotificationRow({ notification: n }: { notification: ReviewNotification }) {
  const approved = n.status === "approved"
  const href = approved && n.slug ? `/api/${n.slug}` : "/submit?tab=mine"

  return (
    <Menu.LinkItem
      render={<Link href={href} />}
      className="flex items-start gap-3 rounded-lg px-2 py-2.5 outline-none data-highlighted:bg-muted"
    >
      <span className="relative mt-0.5 shrink-0">
        <ApiLogo name={n.name} logoUrl={n.logoUrl} className="size-8 rounded-lg" />
        <span
          aria-hidden="true"
          className={cn(
            "absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full ring-2 ring-popover",
            approved ? "bg-emerald-500 text-white" : "bg-zinc-500 text-white"
          )}
        >
          {approved ? (
            <Check className="size-2.5" strokeWidth={3} />
          ) : (
            <X className="size-2.5" strokeWidth={3} />
          )}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-5">
          <span className="font-medium">{n.name}</span>{" "}
          <span className="text-muted-foreground">
            {approved ? "was approved" : "wasn't accepted"}
          </span>
        </span>
        <span className="block text-xs leading-5 text-muted-foreground" suppressHydrationWarning>
          {approved
            ? n.slug
              ? "Now live in the catalog"
              : "Added to the catalog"
            : "Not added to the catalog"}{" "}
          · {relativeTime(n.reviewedAt)}
        </span>
        {n.message && (
          <span className="mt-1.5 line-clamp-3 rounded-md border-l-2 border-border bg-muted/60 px-2 py-1 text-xs leading-relaxed whitespace-pre-line text-foreground/85">
            {n.message}
          </span>
        )}
      </span>
      {n.unread && (
        <span aria-label="Unread" className="mt-2 size-2 shrink-0 rounded-full bg-sky-500" />
      )}
    </Menu.LinkItem>
  )
}
