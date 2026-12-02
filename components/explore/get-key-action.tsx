"use client"

import { KeyRound } from "lucide-react"

import { ActionTooltip } from "@/components/explore/action-tooltip"
import type { AuthType } from "@/lib/apis/constants"
import { keyLabel } from "@/lib/apis/credentials"
import { cn } from "@/lib/utils"

/**
 * "Get Key" quick action for API cards: opens the provider's credentials page
 * in a new tab without triggering the card's own link. Quiet like the other
 * card actions; amber on hover. Renders nothing for APIs that need no
 * credentials.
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
    <ActionTooltip
      label={
        <>
          {label}
          <span className="ml-1 opacity-60">↗</span>
        </>
      }
    >
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
        aria-label={`${label} for ${name} (opens the provider's site in a new tab)`}
        className={cn(
          className,
          "hover:text-amber-600 dark:hover:text-amber-300"
        )}
      >
        <KeyRound aria-hidden="true" />
      </a>
    </ActionTooltip>
  )
}
