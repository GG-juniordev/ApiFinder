import Link from "next/link"
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Globe,
  KeyRound,
  type LucideIcon,
} from "lucide-react"

import { GitHubLogo } from "@/components/ui/github-logo"
import { keyLabel } from "@/lib/apis/credentials"
import { DEFAULT_FILTERS, exploreHref } from "@/lib/apis/filters"
import type { ApiDetails } from "@/lib/apis/types"

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}

function Card({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section aria-label={title} className="rounded-2xl border border-border bg-card">
      <h2 className="border-b border-border px-5 py-3.5 font-display text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {title}
      </h2>
      {children}
    </section>
  )
}

/**
 * Sidebar: credentials, supported languages and external resources. The
 * headline facts live in the strip under the hero.
 */
export function InfoSidebar({ api }: { api: ApiDetails }) {
  const links = [
    api.websiteUrl && { label: "Website", href: api.websiteUrl, icon: Globe },
    { label: "Official documentation", href: api.docsUrl, icon: BookOpen },
    api.githubUrl && { label: "GitHub & SDKs", href: api.githubUrl, icon: GitHubLogo },
    api.statusUrl && { label: "Status page", href: api.statusUrl, icon: Activity },
  ].filter(Boolean) as {
    label: string
    href: string
    icon: LucideIcon | typeof GitHubLogo
  }[]

  return (
    <div className="flex flex-col gap-5">
      <Card title="Access">
        <div className="border-b border-border px-5 py-4">
          {api.apiKeyUrl && api.authType !== "None" && (
            <a
              href={api.apiKeyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              <KeyRound aria-hidden="true" className="size-4" />
              {keyLabel(api.authType)}
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
              />
              <span className="sr-only">(opens {hostname(api.apiKeyUrl)} in a new tab)</span>
            </a>
          )}
          {api.apiKeyUrl && api.authType !== "None" && (
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Opens {hostname(api.apiKeyUrl)}
            </p>
          )}
          {api.authType === "None" && (
            <p className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2.5 text-sm font-medium text-emerald-800 ring-1 ring-emerald-500/20 ring-inset dark:text-emerald-200">
              <KeyRound aria-hidden="true" className="size-4" />
              No API key needed
            </p>
          )}
        </div>

        <div className="px-5 py-4">
          <h3 className="text-xs text-muted-foreground">Works with</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {api.languages.map((language) => (
              <li key={language}>
                <Link
                  href={exploreHref(DEFAULT_FILTERS, { language })}
                  title={`More ${language} APIs`}
                  className="inline-flex h-6 items-center rounded-md border border-border px-2 font-display text-[11px] text-muted-foreground transition-colors outline-none hover:border-foreground/20 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  {language}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card title="Resources">
        <ul className="p-2">
          {links.map(({ label, href, icon: Icon }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-xl px-3 py-2 transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors group-hover:text-foreground">
                  {/* Decorative: lucide icons and GitHubLogo are aria-hidden. */}
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {hostname(href)}
                  </span>
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground motion-reduce:transition-none"
                />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
