import type { ReactNode } from "react"

import { ForceLightBody } from "@/components/force-light-body"
import { CookieBanner } from "@/components/legal/cookie-banner"
import { Footer } from "@/components/marketing/footer"
import { Navbar } from "@/components/marketing/navbar"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * Public chrome: marketing navbar + footer on the light marketing surface.
 * `force-light` pins the theme tokens (app/globals.css), so token-based
 * content (/pricing, the legal pages) renders light here regardless of
 * the visitor's app theme.
 */
export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div
      className={cn(
        marketingFonts,
        "force-light relative flex min-h-dvh flex-col bg-white font-text text-slate-900 antialiased selection:bg-sky-500/20 selection:text-slate-950"
      )}
    >
      <a
        href="#main"
        className="sr-only rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100"
      >
        Skip to content
      </a>

      <ForceLightBody />
      <Navbar />
      <main id="main" className="relative z-10 flex-1">
        {children}
      </main>
      <Footer />
      <CookieBanner />
    </div>
  )
}
