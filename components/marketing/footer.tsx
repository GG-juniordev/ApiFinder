import Link from "next/link"

import Icon from "@/components/ui/Icon"
import { CookiePreferencesButton } from "@/components/legal/cookie-banner"
import { GUIDES, guidePath } from "@/lib/guides"
import { CATALOG_SIZE_LABEL, showcaseApi } from "@/lib/marketing/showcase"

/*
 * Follows the theme on marketing pages and under the public catalog
 * (VisitorShell). The catalog has no `.marketing` palette remap, so the dark
 * colors are explicit `dark:` classes.
 */
const linkClass =
  "rounded-sm text-sm text-slate-600 transition-colors outline-none hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-zinc-400 dark:hover:text-zinc-50"

/** Crawlable links into the public catalog (internal linking for SEO). */
const POPULAR = ["stripe", "openai", "anthropic", "supabase", "resend", "twilio"].map(showcaseApi)

const footerGroups: { title: string; links: { label: string; href: string }[] }[] = [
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
    title: "Popular APIs",
    links: POPULAR.map((api) => ({ label: `${api.name} API`, href: `/api/${api.slug}` })),
  },
  {
    title: "Resources",
    links: [
      ...GUIDES.map((g) => ({ label: g.label, href: guidePath(g.slug) })),
      { label: "How it works", href: "/#how-it-works" },
      { label: "Features", href: "/#features" },
      { label: "FAQ", href: "/#faq" },
      { label: "Sitemap", href: "/sitemap.xml" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
]

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-slate-200/80 bg-slate-50 dark:border-white/10 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
          <div className="max-w-xs">
            <Link
              href="/"
              className="flex w-fit items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Icon className="size-8" />
              <span className="font-display text-sm font-semibold text-slate-950 dark:text-zinc-50">API Finder</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
              The developer API directory: {CATALOG_SIZE_LABEL} curated APIs, direct key links, and
              agent skills for the stack you pick.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-10 sm:grid-cols-4 sm:gap-x-14">
            {footerGroups.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <p className="text-sm font-semibold text-slate-950 dark:text-zinc-50">{group.title}</p>
                <ul className="mt-3.5 space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      {link.href.endsWith(".xml") ? (
                        <a href={link.href} className={linkClass}>
                          {link.label}
                        </a>
                      ) : (
                        <Link href={link.href} className={linkClass}>
                          {link.label}
                        </Link>
                      )}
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

        <div className="mt-14 flex flex-col gap-2 border-t border-slate-200/80 pt-6 text-[13px] text-slate-500 sm:flex-row dark:border-white/10 dark:text-zinc-500 sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} API Finder. All rights reserved.</p>
          <p>Built for developers who&apos;d rather ship than search.</p>
        </div>
        <p className="mt-3 text-xs text-slate-500/80 dark:text-zinc-500/80">
          Product names, logos and brands are property of their respective
          owners and are used for identification only. Listing an API does
          not imply endorsement.
        </p>
      </div>
    </footer>
  )
}
