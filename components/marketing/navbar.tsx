import Link from "next/link"

import Icon from "@/components/ui/Icon"
import { ThemeMenu } from "@/components/app/theme-switcher"
import { CtaLink } from "@/components/marketing/cta-link"
import { MarketingHeader } from "@/components/marketing/marketing-header"
import { MobileNav } from "@/components/marketing/mobile-nav"
import { NavLinksList } from "@/components/marketing/nav-links-list"

/**
 * Marketing navbar. Breakpoints: the full link row needs ~1024px, so links
 * show from `lg`; Log in / Sign up and the theme switch from `md`; the menu
 * button below `lg` (its sheet has the theme switch too).
 * Slides away while scrolling down (MarketingHeader), like the app navbar.
 * The public catalog uses the app navbar itself (components/app/visitor-shell).
 */
export function Navbar() {
  return (
    <MarketingHeader>
      <nav
        aria-label="Main"
        className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr]"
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
          <span className="hidden font-display text-[15px] font-semibold tracking-tight whitespace-nowrap text-slate-950 sm:inline">
            API Finder
          </span>
        </Link>

        <NavLinksList />

        <div className="flex items-center gap-2 justify-self-end">
          <div className="hidden items-center gap-2 md:flex">
            <ThemeMenu />
            <CtaLink href="/login" variant="ghost">
              Log in
            </CtaLink>
            <CtaLink href="/signup">Sign up</CtaLink>
          </div>

          {/* Menu button + sheet below lg */}
          <MobileNav />
        </div>
      </nav>
    </MarketingHeader>
  )
}
