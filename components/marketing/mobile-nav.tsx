"use client"

import { useRef, useState, type MouseEvent } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ArrowUpRight, Menu, Plus, X } from "lucide-react"

import Icon from "@/components/ui/Icon"
import { ThemeMenu } from "@/components/app/theme-switcher"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { CtaLink } from "@/components/marketing/cta-link"
import { isActiveLink } from "@/components/marketing/nav-links-list"
import { marketingFonts } from "@/lib/marketing/fonts"
import { navLinks } from "@/lib/marketing/nav-links"
import { cn } from "@/lib/utils"

/**
 * Hamburger + slide-in sheet for small screens.
 *
 * Carries its own `.marketing` class (the sheet portals outside the
 * marketing wrapper, so it needs the dark-mode palette remap itself), and
 * navigation waits for the close animation so the scroll lock is released
 * before scrolling to an in-page anchor.
 */
export function MobileNav() {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const pendingHref = useRef<string | null>(null)

  function navigate(event: MouseEvent<HTMLAnchorElement>, href: string) {
    event.preventDefault()
    pendingHref.current = href
    setOpen(false)
  }

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen && pendingHref.current) {
          router.push(pendingHref.current)
          pendingHref.current = null
        }
      }}
    >
      <SheetTrigger
        aria-label="Open menu"
        className="flex size-11 items-center justify-center rounded-md text-slate-700 transition-colors outline-none hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-sky-500 lg:hidden"
      >
        <Menu className="size-5" />
      </SheetTrigger>

      <SheetContent
        side="right"
        showCloseButton={false}
        className={cn(
          marketingFonts,
          "marketing w-[85%] gap-0 border-slate-200 bg-white font-text text-slate-900 shadow-xl sm:max-w-sm dark:bg-background"
        )}
      >
        <SheetHeader className="flex-row items-center gap-2.5 border-b border-slate-200 px-5 py-4">
          <Icon className="size-9" />
          <div className="flex-1">
            <SheetTitle className="font-display text-[15px] font-semibold tracking-tight text-slate-950">
              API Finder
            </SheetTitle>
            <SheetDescription className="sr-only">
              Site navigation
            </SheetDescription>
          </div>
          <SheetClose
            aria-label="Close menu"
            className="flex size-11 items-center justify-center rounded-md text-slate-500 transition-colors outline-none hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <X className="size-5" />
          </SheetClose>
        </SheetHeader>

        <nav aria-label="Mobile" className="px-3 py-4">
          <ul className="space-y-1">
            {navLinks.map((link, i) => (
              <li
                key={link.href}
                style={{ animationDelay: `${60 + i * 40}ms` }}
                className="motion-safe:animate-in motion-safe:duration-300 motion-safe:fill-mode-both motion-safe:fade-in motion-safe:slide-in-from-right-4"
              >
                <a
                  href={link.href}
                  aria-current={isActiveLink(link, pathname) ? "page" : undefined}
                  onClick={(event) => navigate(event, link.href)}
                  className={cn(
                    "group flex min-h-12 items-center justify-between rounded-md px-3 text-base font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    link.accent
                      ? "text-sky-700 hover:bg-sky-50"
                      : isActiveLink(link, pathname)
                        ? "bg-sky-50 text-slate-950"
                        : "text-slate-800 hover:bg-slate-100"
                  )}
                >
                  <span className="flex items-center gap-2">
                    {link.accent && (
                      <Plus aria-hidden="true" className="size-4" />
                    )}
                    {link.label}
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto border-t border-slate-200 px-3 py-2">
          <ThemeMenu variant="field" />
        </div>

        <SheetFooter className="mt-0 gap-2 border-t border-slate-200 p-5">
          <CtaLink
            href="/login"
            variant="secondary"
            size="lg"
            className="w-full"
            onClick={(event) => navigate(event, "/login")}
          >
            Log in
          </CtaLink>
          <CtaLink
            href="/signup"
            size="lg"
            className="w-full"
            onClick={(event) => navigate(event, "/signup")}
          >
            Sign up free
          </CtaLink>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
