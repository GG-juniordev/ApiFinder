import type { ReactNode } from "react"

import { AppChromeProvider } from "@/components/app/app-chrome"
import { AppNavbar } from "@/components/app/app-navbar"
import { CommandPalette } from "@/components/app/command-palette"
import { getSearchIndex } from "@/lib/apis/queries"
import type { CurrentUser } from "@/lib/auth/dal"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * Signed-in chrome: smart auto-hiding navbar + ⌘K palette. Used by the (app)
 * route group and by shared pages (e.g. /pricing) for signed-in visitors.
 */
export async function AppShell({
  user,
  children,
}: {
  user: CurrentUser
  children: ReactNode
}) {
  const searchItems = await getSearchIndex()

  return (
    <AppChromeProvider>
      <div
        className={cn(
          marketingFonts,
          "min-h-svh bg-background font-text text-foreground antialiased selection:bg-sky-500/25"
        )}
      >
        <AppNavbar user={user} apiCount={searchItems.length} />
        <CommandPalette items={searchItems} />
        <main className="pt-16">{children}</main>
      </div>
    </AppChromeProvider>
  )
}
