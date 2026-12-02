"use client"

import type { ReactElement, ReactNode } from "react"
import { Tooltip } from "@base-ui/react/tooltip"

import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * Small styled tooltip for icon-only card actions (Save, Ask AI, Get key).
 * `children` is the button or link itself; it keeps its own aria-label, so
 * the tooltip is a visual hint only.
 */
export function ActionTooltip({
  label,
  children,
}: {
  label: ReactNode
  children: ReactElement
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger delay={150} render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={6} className="z-60">
          <Tooltip.Popup
            className={cn(
              marketingFonts,
              "rounded-md bg-foreground px-2 py-1 font-text text-xs font-medium whitespace-nowrap text-background shadow-md transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            {label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
