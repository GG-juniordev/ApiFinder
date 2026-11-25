"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu } from "@base-ui/react/menu"
import { ArrowRight, BookmarkCheck, Compass, Loader2, Sparkles } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { loadSavedApis } from "@/lib/apis/actions"
import type { ApiSearchItem } from "@/lib/apis/types"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

const SHOWN = 8

/**
 * Navbar shortcut to the user's saved APIs: opens a compact list (fetched
 * fresh on every open) with direct links and Ask AI.
 */
export function SavedMenu({ className }: { className?: string }) {
  const [items, setItems] = useState<ApiSearchItem[] | null>(null)
  const [loading, setLoading] = useState(false)

  async function refresh() {
    setLoading(true)
    try {
      setItems(await loadSavedApis())
    } catch {
      setItems((current) => current ?? [])
    } finally {
      setLoading(false)
    }
  }

  return (
    <Menu.Root
      onOpenChange={(open) => {
        if (open) void refresh()
      }}
    >
      <Menu.Trigger
        aria-label="Saved APIs"
        title="Saved APIs"
        className={cn(
          "flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 data-popup-open:bg-muted data-popup-open:text-foreground",
          className
        )}
      >
        <BookmarkCheck aria-hidden="true" className="size-4" />
        <span className="hidden xl:inline">Saved</span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={8} className="z-60">
          <Menu.Popup
            className={cn(
              marketingFonts,
              "w-80 origin-(--transform-origin) rounded-xl border bg-popover font-text text-popover-foreground shadow-[0_20px_50px_-12px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            <div className="flex items-center justify-between border-b px-3.5 py-2.5">
              <p className="text-sm font-semibold tracking-tight">Saved APIs</p>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                {loading && <Loader2 aria-hidden="true" className="size-3 animate-spin" />}
                {items && items.length > 0 && `${items.length} saved`}
              </span>
            </div>

            {items === null ? (
              <div className="space-y-1 p-1.5" aria-busy="true">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="flex items-center gap-2.5 px-2 py-2">
                    <div className="size-6 rounded-md bg-muted" />
                    <div className="h-3.5 flex-1 rounded bg-muted" />
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <p className="text-sm font-medium">No saved APIs yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Tap the bookmark on any API card to keep it here.
                </p>
                <Menu.LinkItem
                  render={<Link href="/explore" />}
                  className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-sky-500 px-3 text-sm font-semibold text-zinc-950 outline-none data-highlighted:bg-sky-400"
                >
                  <Compass aria-hidden="true" className="size-4" />
                  Explore catalog
                </Menu.LinkItem>
              </div>
            ) : (
              <div className="max-h-[min(24rem,60svh)] overflow-y-auto p-1.5">
                {items.slice(0, SHOWN).map((api) => (
                  <div key={api.slug} className="group/row relative">
                    <Menu.LinkItem
                      render={<Link href={`/api/${api.slug}`} />}
                      className="flex items-center gap-2.5 rounded-lg py-1.5 pr-20 pl-2 outline-none data-highlighted:bg-muted"
                    >
                      <ApiLogo name={api.name} logoUrl={api.logoUrl} className="size-6 rounded-md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{api.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {api.protocol} · {api.pricing}
                        </span>
                      </span>
                    </Menu.LinkItem>
                    <Menu.LinkItem
                      render={<Link href={`/ai?api=${encodeURIComponent(api.slug)}`} />}
                      aria-label={`Ask AI about ${api.name}`}
                      className="absolute top-1/2 right-1.5 flex h-7 -translate-y-1/2 items-center gap-1 rounded-md px-2 text-xs font-medium text-sky-700 outline-none data-highlighted:bg-sky-500/10 hover:bg-sky-500/10 dark:text-sky-300"
                    >
                      <Sparkles aria-hidden="true" className="size-3.5" />
                      Ask AI
                    </Menu.LinkItem>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t p-1.5">
              <Menu.LinkItem
                render={<Link href="/saved" />}
                className="flex h-8 items-center justify-between rounded-lg px-2 text-sm font-medium outline-none data-highlighted:bg-muted"
              >
                {items && items.length > SHOWN
                  ? `View all ${items.length} saved APIs`
                  : "Manage saved APIs"}
                <ArrowRight aria-hidden="true" className="size-4 text-muted-foreground" />
              </Menu.LinkItem>
            </div>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
