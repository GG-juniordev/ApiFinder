import Link from "next/link"

import Icon from "@/components/ui/Icon"
import { CookiePreferencesButton } from "@/components/legal/cookie-banner"
import { CATALOG_SIZE_LABEL } from "@/lib/marketing/showcase"

const linkClass =
  "rounded-sm text-sm text-zinc-400 transition-colors outline-none hover:text-zinc-50 focus-visible:ring-2 focus-visible:ring-sky-500"

const footerGroups = [
  {
    title: "Product",
    links: [
      { label: "Explore APIs", href: "/explore" },
      { label: "AI Architect", href: "/ai" },
      { label: "Pricing", href: "/pricing" },
      { label: "Submit an API", href: "/submit" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
    ],
  },
]

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-zinc-800 bg-zinc-900/40">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-xs">
            <Link
              href="/"
              className="flex w-fit items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Icon className="size-8" />
              <span className="font-display text-sm font-semibold text-zinc-50">
                API Finder
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              {CATALOG_SIZE_LABEL} curated APIs, direct key links and an AI
              architect for your stack.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:gap-16">
            {footerGroups.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <p className="text-sm font-medium text-zinc-50">
                  {group.title}
                </p>
                <ul className="mt-3 space-y-2">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  {group.title === "Legal" && (
                    <li>
                      <CookiePreferencesButton className={linkClass} />
                    </li>
                  )}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-zinc-800 pt-6 text-[13px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} API Finder. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
