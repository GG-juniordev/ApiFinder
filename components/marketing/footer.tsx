import Link from "next/link"

import Icon from "@/components/ui/Icon"

const footerGroups = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/#features" },
      { label: "Explore", href: "/#explore" },
      { label: "Pricing", href: "/pricing" },
      { label: "Docs", href: "/docs" },
    ],
  },
  {
    title: "API creators",
    links: [
      { label: "Submit API", href: "/#creators" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "GitHub", href: "https://github.com" },
    ],
  },
]

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-zinc-800 bg-zinc-900/50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div className="max-w-xs">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Icon className="size-8" />
              <span className="font-display text-sm font-semibold text-zinc-50">
                API Finder
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              The API directory for every developer, in every language.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {footerGroups.map((group) => (
              <div key={group.title}>
                <p className="font-display text-xs font-semibold tracking-wider text-zinc-50 uppercase">
                  {group.title}
                </p>
                <ul className="mt-3 space-y-2">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="rounded-sm text-sm text-zinc-400 transition-colors outline-none hover:text-zinc-50 focus-visible:ring-2 focus-visible:ring-sky-500"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-12 border-t border-zinc-800 pt-6 font-display text-xs text-zinc-400">
          © {new Date().getFullYear()} API Finder. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
