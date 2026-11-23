import { cn } from "@/lib/utils"
import type { ApiEntry } from "@/lib/marketing/api-catalog"

type ApiLogoProps = {
  api: Pick<ApiEntry, "name" | "mark" | "logo">
  className?: string
}

/** Rounded monogram tile used as a stand-in for an API's logo. */
export function ApiLogo({ api, className }: ApiLogoProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg font-display text-base font-bold shadow-[0_1px_2px_rgb(0_0_0/0.12)] ring-1 ring-white/10",
        api.logo,
        className
      )}
    >
      {api.mark}
    </span>
  )
}
