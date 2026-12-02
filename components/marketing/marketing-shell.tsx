import type { ReactNode } from "react"

import { CookieBanner } from "@/components/legal/cookie-banner"
import { Footer } from "@/components/marketing/footer"
import { Navbar } from "@/components/marketing/navbar"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * Public chrome: marketing navbar + footer. Follows the visitor's theme
 * (switch in the navbar): `.marketing` remaps the slate palette the light
 * design is built on when dark mode is active (app/globals.css), and
 * token-based content (/pricing, the legal pages) follows the theme tokens.
 */
export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div
      className={cn(
        marketingFonts,
        "marketing relative flex min-h-dvh flex-col bg-white font-text text-slate-900 antialiased selection:bg-sky-500/20 selection:text-slate-950 dark:bg-background"
      )}
    >
      <a
        href="#main"
        className="sr-only rounded-md bg-foreground px-3 py-2 text-sm font-medium text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100"
      >
        Skip to content
      </a>

      <Navbar />
      <main id="main" className="relative z-10 flex-1">
        {children}
      </main>
      <Footer />
      <CookieBanner />
    </div>
  )
}
