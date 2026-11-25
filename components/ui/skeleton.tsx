import { cn } from "@/lib/utils"

/**
 * Loading placeholder with a soft shimmer sweep (static when the user
 * prefers reduced motion).
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden rounded-md bg-muted/70",
        "motion-safe:after:absolute motion-safe:after:inset-0 motion-safe:after:animate-shimmer motion-safe:after:bg-linear-to-r motion-safe:after:from-transparent motion-safe:after:via-foreground/[0.06] motion-safe:after:to-transparent",
        className
      )}
    />
  )
}
