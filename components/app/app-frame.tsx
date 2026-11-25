"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"

import { matchesRoute } from "@/lib/auth/routes"

/**
 * Full-screen app pages that bring their own navigation instead of the
 * top navbar (the AI Workspace has its own sidebar).
 */
const CHROMELESS_ROUTES = ["/ai"] as const

/** Renders the navbar + offset, except on chromeless routes. */
export function AppFrame({
  navbar,
  children,
}: {
  navbar: ReactNode
  children: ReactNode
}) {
  const pathname = usePathname()
  const chromeless = matchesRoute(pathname, CHROMELESS_ROUTES)

  return (
    <>
      {!chromeless && navbar}
      <main className={chromeless ? undefined : "pt-16"}>{children}</main>
    </>
  )
}
