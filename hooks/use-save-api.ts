"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"

import { setApiSaved } from "@/lib/apis/actions"

/**
 * Optimistic save/unsave for one API: the UI updates instantly and rolls
 * back (with an error message) if the server rejects the change. Visitors
 * on the public catalog are sent to log in, then back to this page.
 */
export function useSaveApi({
  apiId,
  initiallySaved,
  initialSaves,
}: {
  apiId: string
  initiallySaved: boolean
  initialSaves: number
}) {
  const [saved, setSaved] = useState(initiallySaved)
  const [saves, setSaves] = useState(initialSaves)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function toggleSave() {
    const next = !saved
    setSaved(next)
    setSaves((n) => n + (next ? 1 : -1))
    setError(null)
    startTransition(async () => {
      const result = await setApiSaved(apiId, next)
      if (!result.ok) {
        if (result.code === "UNAUTHENTICATED") {
          const here = `${window.location.pathname}${window.location.search}`
          setSaved(!next)
          setSaves((n) => n + (next ? -1 : 1))
          router.push(`/login?next=${encodeURIComponent(here)}`)
          return
        }
        setSaved(!next)
        setSaves((n) => n + (next ? -1 : 1))
        setError(result.error)
      }
    })
  }

  return { saved, saves, error, pending, toggleSave }
}
