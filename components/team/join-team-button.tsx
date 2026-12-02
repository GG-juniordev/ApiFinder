"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

import { primaryButton } from "@/components/account/form"
import { joinTeam } from "@/lib/team/actions"

/** Accept an invite, then land on the team page. */
export function JoinTeamButton({
  token,
  teamName,
}: {
  token: string
  teamName: string
}) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  function join() {
    setError(null)
    startTransition(async () => {
      const result = await joinTeam(token)
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success(`Welcome to ${teamName}! You're on the Team plan now.`)
      router.push("/team")
    })
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={join}
        disabled={pending}
        className={primaryButton}
      >
        {pending && (
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        )}
        <span>Join {teamName}</span>
      </button>
      {error && (
        <p role="alert" className="max-w-xs text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
