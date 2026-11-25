"use client"

import { useState, useTransition } from "react"

import { setApiSaved } from "@/lib/apis/actions"

/**
 * Optimistic save/unsave for one API: the UI updates instantly and rolls
 * back (with an error message) if the server rejects the change.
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

  function toggleSave() {
    const next = !saved
    setSaved(next)
    setSaves((n) => n + (next ? 1 : -1))
    setError(null)
    startTransition(async () => {
      const result = await setApiSaved(apiId, next)
      if (!result.ok) {
        setSaved(!next)
        setSaves((n) => n + (next ? -1 : 1))
        setError(result.error)
      }
    })
  }

  return { saved, saves, error, pending, toggleSave }
}
