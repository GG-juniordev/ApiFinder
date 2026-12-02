"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { Heart } from "lucide-react"

import { setTeamFavorite } from "@/lib/team/actions"
import { cn } from "@/lib/utils"

/** Add an API to (or remove it from) the team's favorites, optimistically. */
export function TeamFavoriteButton({
  apiId,
  apiName,
  teamName,
  initiallyFavorite,
}: {
  apiId: string
  apiName: string
  teamName: string
  initiallyFavorite: boolean
}) {
  const [favorite, setFavorite] = useState(initiallyFavorite)
  const [pending, startTransition] = useTransition()

  function toggle() {
    const next = !favorite
    setFavorite(next)
    startTransition(async () => {
      const result = await setTeamFavorite(apiId, next)
      if (!result.ok) {
        setFavorite(!next)
        toast.error(result.error)
        return
      }
      toast.success(
        next
          ? `${apiName} added to ${teamName}'s favorites.`
          : `${apiName} removed from team favorites.`
      )
    })
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={favorite}
      title={
        favorite
          ? `In ${teamName}'s favorites`
          : `Add to ${teamName}'s favorites`
      }
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-wait",
        favorite
          ? "border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:text-rose-300"
          : "border-border bg-background text-foreground hover:bg-muted"
      )}
    >
      <Heart
        aria-hidden="true"
        className={cn(
          "size-4 transition-transform",
          favorite && "fill-current motion-safe:scale-110"
        )}
      />
      Team favorite
    </button>
  )
}
