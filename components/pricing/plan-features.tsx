import { Check } from "lucide-react"

import type { PlanFeature } from "@/lib/pricing"
import { cn } from "@/lib/utils"

/** Marks a feature that is announced but not shipped yet. */
export function SoonBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-[18px] shrink-0 items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 font-display text-[10px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-300",
        className
      )}
    >
      Soon
    </span>
  )
}

/** A plan's feature checklist (pricing cards, checkout, Settings → Billing). */
export function PlanFeatures({
  features,
  className,
  itemClassName,
}: {
  features: PlanFeature[]
  className?: string
  itemClassName?: string
}) {
  return (
    <ul className={cn("space-y-3 text-sm", className)}>
      {features.map((feature) => (
        <li
          key={feature.label}
          className={cn("flex items-start gap-3", itemClassName)}
        >
          <Check
            aria-hidden="true"
            className={cn(
              "mt-0.5 size-4 shrink-0",
              feature.soon ? "text-muted-foreground/60" : "text-sky-500"
            )}
          />
          <span
            className={cn(
              "flex flex-wrap items-center gap-x-2 gap-y-1",
              feature.soon && "text-muted-foreground"
            )}
          >
            {feature.label}
            {feature.soon && <SoonBadge />}
          </span>
        </li>
      ))}
    </ul>
  )
}
