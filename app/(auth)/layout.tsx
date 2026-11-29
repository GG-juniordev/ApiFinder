import Link from "next/link"

import Icon from "@/components/ui/Icon"
import { AuthShowcase } from "@/components/auth/auth-showcase"
import { CookieBanner } from "@/components/legal/cookie-banner"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div
      className={cn(
        marketingFonts,
        "grid min-h-svh w-full bg-background font-text text-foreground lg:grid-cols-2"
      )}
    >
      {/* Form column */}
      <div className="relative isolate flex flex-col overflow-hidden px-6 py-8 sm:px-10">
        <Link
          href="/"
          className="flex w-fit items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <Icon eager className="size-9" />
          <span className="font-display text-[15px] font-semibold tracking-tight">
            API Finder
          </span>
        </Link>

        <main className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm space-y-8 motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
            {children}
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} API Finder</span>
          <nav aria-label="Legal" className="flex gap-4">
            <Link href="/terms" className="hover:text-foreground">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
          </nav>
        </footer>
      </div>

      {/* Visual column (desktop only) */}
      <div className="hidden p-3 lg:block">
        <AuthShowcase />
      </div>

      <CookieBanner />
    </div>
  )
}
