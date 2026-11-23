import type { ReactNode } from "react"

import { Footer } from "@/components/marketing/footer"
import { Navbar } from "@/components/marketing/navbar"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * Public chrome: marketing navbar + footer on the always-dark marketing
 * surface. `dark` pins the theme tokens so token-based content (e.g. the
 * /pricing page) renders dark here regardless of the visitor's app theme.
 */
export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div
      className={cn(
        marketingFonts,
        "dark relative flex min-h-dvh flex-col bg-zinc-950 font-text text-zinc-100 antialiased scheme-dark selection:bg-sky-500/40 selection:text-zinc-50"
      )}
    >
      <a
        href="#main"
        className="sr-only rounded-md bg-white px-3 py-2 text-sm font-medium text-zinc-950 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100"
      >
        Skip to content
      </a>

      {/* Swiss grid frame: hairlines marking the content column */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 z-0 hidden w-full max-w-6xl -translate-x-1/2 border-x border-zinc-800/70 lg:block"
      />

      <Navbar />
      <main id="main" className="relative z-10 flex-1">
        {children}
      </main>
      <Footer />
    </div>
  )
}
