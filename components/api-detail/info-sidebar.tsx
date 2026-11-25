import Link from "next/link"
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Globe,
  KeyRound,
  Layers,
  Network,
  Trophy,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import { CopyButton } from "@/components/api-detail/copy-button"
import { PricingBadge } from "@/components/explore/api-card"
import { GitHubLogo } from "@/components/ui/github-logo"
import type { AuthType, Pricing } from "@/lib/apis/constants"
import { keyLabel } from "@/lib/apis/credentials"
import { DEFAULT_FILTERS, exploreHref } from "@/lib/apis/filters"
import type { ApiDetails } from "@/lib/apis/types"

const authHints: Record<AuthType, string> = {
  "API Key": "Secret key sent with each request",
  OAuth2: "User-authorized access tokens",
  Bearer: "Token in the Authorization header",
  None: "No credentials required",
}

const pricingHints: Record<Pricing, string> = {
  Free: "Free to use",
  Freemium: "Free tier with paid plans",
  Paid: "Paid plans only",
}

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
    <section
      aria-label={title}
      className="rounded-2xl border border-border bg-card"
    >
      <h2 className="border-b border-border px-5 py-3.5 font-display text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {title}
      </h2>
      {children}
    </section>
  )
}

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-3 px-5 py-3.5">
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
      />
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm">{children}</dd>
      </div>
    </div>
  )
}

export function InfoSidebar({
  api,
  categoryRank,
}: {
  api: ApiDetails
  categoryRank: number | null
}) {
  const links = [
    { label: "Official documentation", href: api.docsUrl, icon: BookOpen },
    api.websiteUrl && { label: "Website", href: api.websiteUrl, icon: Globe },
    api.githubUrl && {
      label: "GitHub & SDKs",
      href: api.githubUrl,
      icon: GitHubLogo,
    },
    api.statusUrl && {
      label: "Status page",
      href: api.statusUrl,
      icon: Activity,
    },
  ].filter(Boolean) as {
    label: string
    href: string
    icon: LucideIcon | typeof GitHubLogo
  }[]

  return (
    <div className="flex flex-col gap-5">
      <Card title="API info">
        {api.apiKeyUrl && api.authType !== "None" && (
          <div className="border-b border-border px-5 py-4">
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
                className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
              <span className="sr-only">(opens {hostname(api.apiKeyUrl)} in a new tab)</span>
            </a>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Opens {hostname(api.apiKeyUrl)}
            </p>
          </div>
        )}
        {api.baseUrl && (
          <div className="border-b border-border px-5 py-4">
            <p className="text-xs text-muted-foreground">Base URL</p>
            <div className="mt-1.5 flex items-center gap-1 rounded-lg border border-border bg-muted/40 py-1 pr-1 pl-3">
              <code
                className="min-w-0 flex-1 truncate font-display text-[13px]"
                title={api.baseUrl}
              >
                {api.baseUrl}
              </code>
              <CopyButton value={api.baseUrl} label="Copy base URL" />
            </div>
          </div>
        )}

        <dl className="divide-y divide-border">
          <InfoRow icon={KeyRound} label="Authentication">
            <span className="font-medium">{api.authType}</span>
            <span className="block text-xs text-muted-foreground">
              {authHints[api.authType]}
            </span>
          </InfoRow>
          <InfoRow icon={Wallet} label="Pricing">
            <span className="flex flex-wrap items-center gap-2">
              <PricingBadge pricing={api.pricing} />
              <span className="text-xs text-muted-foreground">
                {pricingHints[api.pricing]}
              </span>
            </span>
          </InfoRow>
          <InfoRow icon={Network} label="Protocol">
            <span className="font-medium">{api.protocol}</span>
          </InfoRow>
          <InfoRow icon={Trophy} label="Popularity">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                <Bookmark aria-hidden="true" className="size-3.5" />
                {api.popularityScore.toLocaleString("en")} saves
              </span>
              {categoryRank && (
                <span className="text-xs text-muted-foreground">
                  #{categoryRank} in {api.category}
                </span>
              )}
            </span>
          </InfoRow>
          <InfoRow icon={Layers} label="Languages">
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {api.languages.map((language) => (
                <li key={language}>
                  <Link
                    href={exploreHref(DEFAULT_FILTERS, { language })}
                    className="inline-flex h-6 items-center rounded-md border border-border px-2 font-display text-[11px] text-muted-foreground transition-colors outline-none hover:border-foreground/20 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    {language}
                  </Link>
                </li>
              ))}
            </ul>
          </InfoRow>
        </dl>
      </Card>

      <Card title="Resources">
        <ul className="p-2">
          {links.map(({ label, href, icon: Icon }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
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
