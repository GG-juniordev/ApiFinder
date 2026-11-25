"use client"

import { Tooltip } from "@base-ui/react/tooltip"
import { ArrowUpRight, KeyRound } from "lucide-react"

import type { AuthType } from "@/lib/apis/constants"
import { keyLabel } from "@/lib/apis/credentials"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * "Get Key" quick action for API cards: opens the provider's credentials page
 * in a new tab without triggering the card's own link. Renders nothing for
 * APIs that need no credentials.
 */
export function GetKeyAction({
  name,
  authType,
  url,
  className,
}: {
  name: string
  authType: AuthType
  url: string | null
  className: string
}) {
  if (!url || authType === "None") return null
  const label = keyLabel(authType)

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        delay={150}
        render={
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => event.stopPropagation()}
            aria-label={`${label} for ${name} (opens the provider's site in a new tab)`}
            className={cn(className, "text-amber-600 dark:text-amber-300")}
          />
        }
      >
        <KeyRound aria-hidden="true" className="size-4" />
        <ArrowUpRight
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-background p-px text-muted-foreground ring-1 ring-border"
        />
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side="left" sideOffset={8} className="z-60">
          <Tooltip.Popup
            className={cn(
              marketingFonts,
              "rounded-md bg-foreground px-2 py-1 font-text text-xs font-medium text-background shadow-md transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            {label}
            <span className="ml-1 opacity-60">↗</span>
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
