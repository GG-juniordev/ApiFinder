import type { ReactNode } from "react"

import { AppChromeProvider } from "@/components/app/app-chrome"
import { AppFrame } from "@/components/app/app-frame"
import { AppNavbar } from "@/components/app/app-navbar"
import { AppToaster } from "@/components/app/app-toaster"
import { CommandPalette } from "@/components/app/command-palette"
import { ForceLightBody } from "@/components/force-light-body"
import { CookieBanner } from "@/components/legal/cookie-banner"
import { Footer } from "@/components/marketing/footer"
import { getApiCount } from "@/lib/apis/queries"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * Signed-out chrome for the public catalog (/explore, /api/<slug>): the
 * exact app navbar (fixed, hides on scroll down, ⌘K search) in its visitor
 * variant, pinned to the light theme, plus the marketing footer for its
 * crawlable links. Mirrors AppShell so both states behave identically.
 */
export async function VisitorShell({ children }: { children: ReactNode }) {
  const apiCount = await getApiCount()

  return (
    <AppChromeProvider>
      <div
        className={cn(
          marketingFonts,
          "force-light min-h-svh bg-background font-text text-foreground antialiased selection:bg-sky-500/25"
        )}
      >
        <ForceLightBody />
        <AppFrame navbar={<AppNavbar user={null} apiCount={apiCount} />}>
          {children}
        </AppFrame>
        <Footer />
        <CommandPalette />
        <AppToaster />
        <CookieBanner />
      </div>
    </AppChromeProvider>
  )
}
