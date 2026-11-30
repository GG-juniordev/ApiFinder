import Link from "next/link"

import Icon from "@/components/ui/Icon"
import { AuthShowcase } from "@/components/auth/auth-showcase"
import { ForceLightBody } from "@/components/force-light-body"
import { CookieBanner } from "@/components/legal/cookie-banner"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * Auth pages, pinned light (`force-light`). Phones and tablets: a centered
 * card on a slate wash. Desktop (lg+): split screen, with the form on the
 * left and the product showcase on the right.
 */
export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div
      className={cn(
        marketingFonts,
        "force-light grid min-h-svh w-full bg-slate-50 font-text text-foreground selection:bg-sky-500/20 lg:grid-cols-2 lg:bg-white"
      )}
    >
      {/* Form column */}
      <div className="relative isolate flex flex-col overflow-hidden px-4 py-6 sm:px-10 sm:py-8">
        <Link
          href="/"
          aria-label="API Finder home"
          className="flex w-fit items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <Icon eager className="size-9" />
          <span className="font-display text-[15px] font-semibold tracking-tight text-slate-950">
            API Finder
          </span>
        </Link>

        <main className="flex flex-1 items-center justify-center py-10 sm:py-12">
          <div className="w-full max-w-100 space-y-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_20px_50px_-30px_rgb(15_23_42/0.25)] motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in motion-safe:slide-in-from-bottom-2 sm:p-8 lg:max-w-sm lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            {children}
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} API Finder</span>
          <nav aria-label="Legal" className="flex gap-4">
            <Link href="/terms" className="rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500">
              Terms of Service
            </Link>
            <Link href="/privacy" className="rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500">
              Privacy Policy
            </Link>
          </nav>
        </footer>
      </div>

      {/* Product showcase (desktop only) */}
      <div className="hidden p-3 lg:block">
        <AuthShowcase />
      </div>

      <CookieBanner />
      <ForceLightBody />
    </div>
  )
}
