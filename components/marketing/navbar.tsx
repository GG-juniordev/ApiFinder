import Link from "next/link"
import { Plus } from "lucide-react"

import Icon from "@/components/ui/Icon"
import { CtaLink } from "@/components/marketing/cta-link"
import { MobileNav } from "@/components/marketing/mobile-nav"
import { navLinks } from "@/lib/marketing/nav-links"
import { cn } from "@/lib/utils"

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/70 backdrop-blur-md backdrop-saturate-150">
      <nav
        aria-label="Main"
        className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-6 md:grid-cols-[1fr_auto_1fr]"
      >
        <Link
          href="/"
          aria-label="API Finder home"
          className="group flex items-center gap-2.5 justify-self-start rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
        >
          <Icon
            eager
            className="size-9 motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-rotate-6"
          />
          <span className="hidden font-display text-[15px] font-semibold tracking-tight whitespace-nowrap text-zinc-50 md:inline">
            API Finder
          </span>
        </Link>

        {/* Desktop links */}
        <ul className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={cn(
                  "flex items-center gap-1 rounded-md px-2.5 py-2 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 lg:px-3",
                  link.accent
                    ? "font-medium text-sky-400 hover:bg-sky-500/10 hover:text-sky-300"
                    : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-50"
                )}
              >
                {link.accent && (
                  <Plus aria-hidden="true" className="size-3.5" />
                )}
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2 justify-self-end">
          {/* Desktop actions */}
          <div className="hidden items-center gap-2 md:flex">
            <CtaLink href="/login" variant="ghost">
              Log in
            </CtaLink>
            <CtaLink href="/signup">Sign up</CtaLink>
          </div>

          {/* Mobile hamburger + sheet */}
          <MobileNav />
        </div>
      </nav>
    </header>
  )
}
