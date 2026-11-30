"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Plus } from "lucide-react"

import { navLinks, type NavLink } from "@/lib/marketing/nav-links"
import { cn } from "@/lib/utils"

/**
 * Whether a nav link is the current page. The catalog's detail pages
 * (/api/<slug>) belong to Explore; in-page anchors ("/#features") never are.
 */
export function isActiveLink(link: NavLink, pathname: string) {
  if (link.href.includes("#")) return false
  if (link.href === "/explore") return pathname === "/explore" || pathname.startsWith("/api/")
  return pathname === link.href || pathname.startsWith(`${link.href}/`)
}

/** Desktop marketing nav links, with the current page marked. */
export function NavLinksList() {
  const pathname = usePathname()

  return (
    <ul className="hidden items-center gap-1 lg:flex">
      {navLinks.map((link) => {
        const active = isActiveLink(link, pathname)
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-1 rounded-md px-3 py-2 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                link.accent
                  ? "font-medium text-sky-700 hover:bg-sky-50 hover:text-sky-800"
                  : active
                    ? "font-medium text-slate-950"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              )}
            >
              {link.accent && <Plus aria-hidden="true" className="size-3.5" />}
              {link.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-sky-500"
                />
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
