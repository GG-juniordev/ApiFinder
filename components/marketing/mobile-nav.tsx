"use client"

import { useRef, useState, type MouseEvent } from "react"
import { useRouter } from "next/navigation"
import { ArrowUpRight, Menu, Plus, X } from "lucide-react"

import Icon from "@/components/ui/Icon"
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
import { marketingFonts } from "@/lib/marketing/fonts"
import { navLinks } from "@/lib/marketing/nav-links"
import { cn } from "@/lib/utils"

/**
 * Hamburger + slide-in sheet for small screens.
 *
 * Styled with explicit dark classes (the sheet portals outside the marketing
 * wrapper), and navigation waits for the close animation so the scroll lock
 * is released before scrolling to an in-page anchor.
 */
export function MobileNav() {
  const router = useRouter()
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
        className="flex size-11 items-center justify-center rounded-md text-zinc-300 transition-colors outline-none hover:bg-zinc-800/70 hover:text-zinc-50 focus-visible:ring-2 focus-visible:ring-sky-500 md:hidden"
      >
        <Menu className="size-5" />
      </SheetTrigger>

      <SheetContent
        side="right"
        showCloseButton={false}
        className={cn(
          marketingFonts,
          "w-[85%] gap-0 border-zinc-800 bg-zinc-950 font-text text-zinc-100 shadow-xl sm:max-w-sm"
        )}
      >
        <SheetHeader className="flex-row items-center gap-2.5 border-b border-zinc-800 px-5 py-4">
          <Icon className="size-9" />
          <div className="flex-1">
            <SheetTitle className="font-display text-[15px] font-semibold tracking-tight text-zinc-50">
              API Finder
            </SheetTitle>
            <SheetDescription className="sr-only">
              Site navigation
            </SheetDescription>
          </div>
          <SheetClose
            aria-label="Close menu"
            className="flex size-11 items-center justify-center rounded-md text-zinc-400 transition-colors outline-none hover:bg-zinc-800/70 hover:text-zinc-50 focus-visible:ring-2 focus-visible:ring-sky-500"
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
                  onClick={(event) => navigate(event, link.href)}
                  className={cn(
                    "group flex min-h-12 items-center justify-between rounded-md px-3 text-base font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    link.accent
                      ? "text-sky-400 hover:bg-sky-500/10"
                      : "text-zinc-200 hover:bg-zinc-800/70"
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
                    className="size-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <SheetFooter className="gap-2 border-t border-zinc-800 p-5">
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
            Sign up
          </CtaLink>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
