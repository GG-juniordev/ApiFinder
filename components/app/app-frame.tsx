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
      {/* First Tab stop: jump past the navbar (WCAG 2.4.1). */}
      <a
        href="#main"
        className="sr-only rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100]"
      >
        Skip to content
      </a>
      {!chromeless && navbar}
      <main
        id="main"
        tabIndex={-1}
        className={chromeless ? "outline-none" : "pt-16 outline-none"}
      >
        {children}
      </main>
    </>
  )
}
