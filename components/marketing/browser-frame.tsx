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
        "overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04),0_32px_80px_-40px_rgb(15_23_42/0.35)]",
        className
      )}
    >
      <div className="flex h-9 items-center border-b border-slate-200/80 bg-slate-50/80 px-3.5">
        <div aria-hidden="true" className="flex w-12 gap-1.5">
          <span className="size-2.5 rounded-full bg-slate-200" />
          <span className="size-2.5 rounded-full bg-slate-200" />
          <span className="size-2.5 rounded-full bg-slate-200" />
        </div>
        <span className="mx-auto truncate rounded-md border border-slate-200/80 bg-white px-3 py-0.5 dark:bg-background font-display text-[11px] text-slate-500">
          {url}
        </span>
        <span aria-hidden="true" className="w-12" />
      </div>
      {children}
    </div>
  )
}
