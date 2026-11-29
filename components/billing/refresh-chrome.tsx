"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/**
 * Re-renders the server layout once after a plan change. The app shell
 * (navbar "Upgrade" button) renders alongside the page and persists across
 * client navigations, so without this it would keep the old plan.
 */
export function RefreshChrome() {
  const router = useRouter()
  useEffect(() => {
    router.refresh()
  }, [router])
  return null
}
