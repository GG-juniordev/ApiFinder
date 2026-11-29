import { ApiLogo } from "@/components/app/api-logo"
import type { Pricing } from "@/lib/apis/constants"
import type { ShowcaseApi } from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

const pricingTone: Record<Pricing, string> = {
  Free: "text-emerald-400",
  Freemium: "text-zinc-400",
  Paid: "text-zinc-500",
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
 * in components/explore/api-card.tsx). Dark marketing surface only.
 */
export function MiniApiCard({
  api,
  priority = false,
  className,
}: {
  api: ShowcaseApi
  priority?: boolean
  className?: string
}) {
  return (
    <div className={cn("group/mini flex flex-col", className)}>
      <div className="relative flex aspect-[8/6] items-center justify-center rounded-xl bg-zinc-900 ring-1 ring-zinc-800/80 transition-colors duration-200 ring-inset group-hover/mini:bg-zinc-800/70">
        <ApiLogo
          name={api.name}
          logoUrl={api.logoUrl}
          priority={priority}
          className="aspect-square h-auto w-[26%] min-w-10"
        />
      </div>
      <div className="mt-2 flex items-start justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-zinc-100">
            {api.name}
          </p>
          <p className="truncate text-[11px] text-zinc-500">{api.tagline}</p>
        </div>
        <MiniPricingBadge pricing={api.pricing} className="mt-0.5 shrink-0" />
      </div>
    </div>
  )
}
