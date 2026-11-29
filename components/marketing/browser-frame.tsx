import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/** Minimal window chrome around a product preview. */
export function BrowserFrame({
  url,
  children,
  className,
}: {
  url: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-[0_24px_64px_-32px_rgb(0_0_0/0.9)]",
        className
      )}
    >
      <div className="flex h-9 items-center border-b border-zinc-800 px-3.5">
        <div aria-hidden="true" className="flex w-12 gap-1.5">
          <span className="size-2.5 rounded-full bg-zinc-800" />
          <span className="size-2.5 rounded-full bg-zinc-800" />
          <span className="size-2.5 rounded-full bg-zinc-800" />
        </div>
        <span className="mx-auto truncate text-[11px] text-zinc-500">
          {url}
        </span>
        <span aria-hidden="true" className="w-12" />
      </div>
      {children}
    </div>
  )
}
