import { Check, KeyRound } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import type { Pricing } from "@/lib/apis/constants"
import type { ShowcaseApi } from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

const pricingTone: Record<Pricing, string> = {
  Free: "text-emerald-700",
  Freemium: "text-slate-600",
  Paid: "text-slate-500",
}

export function MiniPricingBadge({
  pricing,
  className,
}: {
  pricing: Pricing
  className?: string
}) {
  return (
    <span className={cn("text-[11px]", pricingTone[pricing], className)}>
      {pricing}
    </span>
  )
}

/**
 * Compact Mobbin-style API card for marketing previews (the real one lives
 * in components/explore/api-card.tsx). Marketing surface only: its slate
 * colors rely on the `.marketing` dark-mode palette remap.
 */
export function MiniApiCard({
  api,
  priority = false,
  keyBadge = false,
  selected = false,
  className,
}: {
  api: ShowcaseApi
  priority?: boolean
  /** Show the "Get Key" badge (APIs with a known key page). */
  keyBadge?: boolean
  /** Added to the Project Stack (hero preview): azure ring + check. */
  selected?: boolean
  className?: string
}) {
  return (
    <div className={cn("group/mini flex flex-col", className)}>
      <div
        className={cn(
          "relative flex aspect-[8/6] items-center justify-center rounded-xl ring-inset transition-[background-color,box-shadow] duration-300",
          selected
            ? "bg-sky-50 ring-2 ring-sky-400"
            : "bg-slate-50 ring-1 ring-slate-200/80 group-hover/mini:bg-slate-100"
        )}
      >
        <span
          className={cn(
            "absolute top-2 left-2 flex size-5 items-center justify-center rounded-full bg-sky-500 text-white shadow-[0_1px_2px_rgb(2_132_199/0.4)] transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
            selected ? "scale-100 opacity-100" : "scale-50 opacity-0"
          )}
        >
          <Check aria-hidden="true" className="size-3" strokeWidth={3} />
        </span>
        <ApiLogo
          name={api.name}
          logoUrl={api.logoUrl}
          priority={priority}
          className="aspect-square h-auto w-[26%] min-w-10"
        />
        {keyBadge && api.keyUrl && (
          <span className="absolute top-2 right-2 inline-flex h-5 items-center gap-1 rounded-full border border-sky-200 bg-white px-1.5 text-[10px] font-semibold text-sky-700 shadow-[0_1px_2px_rgb(15_23_42/0.06)] dark:bg-card">
            <KeyRound aria-hidden="true" className="size-2.5" />
            Get Key
          </span>
        )}
      </div>
      <div className="mt-2 flex items-start justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-slate-900">
            {api.name}
          </p>
          <p className="truncate text-[11px] text-slate-500">{api.tagline}</p>
        </div>
        <MiniPricingBadge pricing={api.pricing} className="mt-0.5 shrink-0" />
      </div>
    </div>
  )
}
