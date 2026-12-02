import Link from "next/link"
import type { ReactNode } from "react"
import {
  ArrowRight,
  Bookmark,
  Code2,
  Crown,
  FolderKanban,
  MessageSquare,
  Package,
  Plus,
  Send,
  Settings,
  Wallet,
} from "lucide-react"

import {
  PlanPill,
  ProgressBar,
  relativeTime,
} from "@/components/account/plan-pill"
import { ApiLogo } from "@/components/app/api-logo"
import { Avatar } from "@/components/app/profile-menu"
import { ActivityChart } from "@/components/dashboard/activity-chart"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { ProjectsTable } from "@/components/dashboard/projects-table"
import type { ActivityItem } from "@/lib/account/queries"
import type { Profile, RecentChat, Submission } from "@/lib/account/types"
import {
  BUDGET_OPTIONS,
  budgetLabel,
  languageLabel,
  packageManagerInfo,
} from "@/lib/ai/context"
import type { Usage } from "@/lib/ai/plan"
import type { Api } from "@/lib/apis/types"
import type { CurrentUser } from "@/lib/auth/dal"
import type { PlanId } from "@/lib/pricing"
import { Footer } from "@/components/marketing/footer"
import { cn } from "@/lib/utils"

export type DashboardData = {
  viewer: CurrentUser
  profile: Profile
  plan: PlanId
  usage: Usage
  projects: RecentChat[]
  favorites: Pick<Api, "id" | "slug" | "name" | "logoUrl">[]
  savedCount: number
  submissions: Pick<Submission, "status">[]
  /** ISO timestamps of AI messages sent (last 14 days). */
  activity: string[]
  feed: ActivityItem[]
  now: number
}

/** Hairline borders per the dashboard spec (light / dark). */
const hairline = "border-slate-200/80 dark:border-zinc-800/80"
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
const cardMotion =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:fill-mode-both motion-safe:duration-500"

// -----------------------------------------------------------------------------
// Building blocks
// -----------------------------------------------------------------------------

function Card({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  return (
    <section
      className={cn(
        "rounded-xl border bg-card",
        hairline,
        cardMotion,
        className
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </section>
  )
}

function CardHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header
      className={cn(
        "flex h-11 shrink-0 items-center justify-between gap-3 border-b px-4 sm:px-5",
        hairline
      )}
    >
      <h2 className="truncate text-[13px] font-semibold tracking-tight">
        {title}
      </h2>
      {action}
    </header>
  )
}

function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex shrink-0 items-center gap-1 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
        focusRing
      )}
    >
      {children}
      <ArrowRight
        aria-hidden="true"
        className="size-3 transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  )
}

function Metric({
  icon: MetricIcon,
  label,
  value,
  suffix,
  children,
  footer,
  delay,
}: {
  icon: typeof Bookmark
  label: string
  value: ReactNode
  suffix?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  delay: number
}) {
  return (
    <Card className="flex min-w-0 flex-col p-3.5 sm:p-4" delay={delay}>
      <p className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted-foreground">
        <MetricIcon aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </p>
      <p className="mt-1.5 font-display text-xl font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-2xl">
        {value}
        {suffix && (
          <span className="ml-1 font-text text-sm font-normal text-muted-foreground">
            {suffix}
          </span>
        )}
      </p>
      {children && <div className="mt-2">{children}</div>}
      {footer && (
        <div className="mt-auto pt-2.5 text-xs text-muted-foreground">
          {footer}
        </div>
      )}
    </Card>
  )
}

function DefaultRow({
  icon: RowIcon,
  label,
  value,
  hint,
}: {
  icon: typeof Code2
  label: string
  value: string | null
  hint?: string
}) {
  return (
    <div className="flex h-9 items-center justify-between gap-3">
      <dt className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
        <RowIcon aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="shrink-0 text-right text-sm">
        {value ? (
          <>
            <span className="font-medium">{value}</span>
            {hint && (
              <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">
                {hint}
              </span>
            )}
          </>
        ) : (
          <span className="text-muted-foreground">Not set</span>
        )}
      </dd>
    </div>
  )
}

// -----------------------------------------------------------------------------
// View
// -----------------------------------------------------------------------------

/**
 * The account dashboard. Phones: one column. Tablets: the side cards sit two
 * up under the lists. Desktop: a main column (projects, activity) beside a
 * side column. Cards always take their content's height, and long lists are
 * capped (projects behind "Show all"), so nothing stretches or scrolls inside.
 */
export function DashboardView({
  viewer,
  profile,
  plan,
  usage,
  projects,
  favorites,
  savedCount,
  submissions,
  activity,
  feed,
  now,
}: DashboardData) {
  const free = plan === "explorer"
  const { projects: projectQuota, daily } = usage

  const pending = submissions.filter((s) => s.status === "pending").length
  const approved = submissions.filter((s) => s.status === "approved").length
  const rejected = submissions.filter((s) => s.status === "rejected").length
  const submissionSummary = [
    pending && `${pending} pending`,
    approved && `${approved} approved`,
    rejected && `${rejected} rejected`,
  ]
    .filter(Boolean)
    .join(", ")

  const pm = packageManagerInfo(
    profile.defaultLanguage,
    profile.defaultPackageManager
  )
  const budget = profile.defaultBudget

  return (
    // Fills the viewport under the 4rem navbar, so the footer sits at the
    // bottom on short pages; the footer spans the full width outside the
    // centered content column.
    <div className="flex min-h-[calc(100svh-4rem)] flex-col">
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 sm:px-6">
        {/* 1. Profile & plan */}
        <header className="flex flex-col gap-4 pt-5 pb-4 sm:flex-row sm:items-center sm:justify-between sm:pt-6 sm:pb-5">
          <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
            <Avatar
              user={viewer}
              className="size-11 shrink-0 text-base ring-1 ring-slate-200/80 sm:size-12 dark:ring-zinc-800/80"
            />
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate font-display text-lg font-semibold tracking-tight sm:text-xl">
                  {viewer.name ?? "Your dashboard"}
                </h1>
                <PlanPill plan={plan} className="shrink-0" />
              </div>
              <p className="mt-0.5 truncate text-sm text-muted-foreground">
                {profile.username ? `@${profile.username} · ` : ""}
                {viewer.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {free && (
              <Link
                href="/pricing"
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/5 px-3 text-sm font-medium whitespace-nowrap text-sky-700 transition-colors hover:bg-sky-500/10 dark:text-sky-300",
                  focusRing
                )}
              >
                <Crown aria-hidden="true" className="size-4" />
                <span className="sm:hidden">Upgrade</span>
                <span className="hidden sm:inline">Upgrade to Pro</span>
              </Link>
            )}
            {/* Icon only on phones (also in the profile menu). */}
            <Link
              href="/settings"
              aria-label="Settings"
              className={cn(
                "inline-flex size-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border bg-background text-sm font-medium transition-colors hover:bg-muted sm:w-auto sm:px-3",
                hairline,
                focusRing
              )}
            >
              <Settings aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Settings</span>
            </Link>
            <Link
              href="/ai"
              className={cn(
                "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3.5 text-sm font-semibold whitespace-nowrap text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors hover:bg-sky-400 sm:flex-none",
                focusRing
              )}
            >
              <Plus aria-hidden="true" className="size-4" />
              New AI Project
            </Link>
          </div>
        </header>

        {/* 2. Usage & account */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <Metric
            icon={FolderKanban}
            label="AI projects"
            delay={0}
            value={
              projectQuota.limit !== null ? projectQuota.used : "Unlimited"
            }
            suffix={
              projectQuota.limit !== null
                ? `/ ${projectQuota.limit}`
                : undefined
            }
            footer={
              projectQuota.limit !== null
                ? projectQuota.used >= projectQuota.limit
                  ? "Limit reached"
                  : `${projectQuota.limit - projectQuota.used} slot${projectQuota.limit - projectQuota.used === 1 ? "" : "s"} left`
                : `${projectQuota.used} saved`
            }
          >
            {projectQuota.limit !== null && (
              <ProgressBar
                value={projectQuota.used}
                max={projectQuota.limit}
                label="AI projects used"
              />
            )}
          </Metric>

          <Metric
            icon={MessageSquare}
            label="AI messages left"
            delay={40}
            value={daily.limit !== null ? daily.remaining : "Unlimited"}
            suffix={daily.limit !== null ? `/ ${daily.limit}` : undefined}
            footer={
              daily.limit !== null
                ? daily.resetAt && daily.used > 0
                  ? `More ${relativeTime(daily.resetAt, now)}`
                  : "Rolling 24h window"
                : "No daily cap"
            }
          >
            {daily.limit !== null && (
              <ProgressBar
                value={daily.used}
                max={daily.limit}
                label="Daily AI messages used"
              />
            )}
          </Metric>

          <Metric
            icon={Bookmark}
            label="Saved APIs"
            delay={80}
            value={savedCount}
            footer={<ArrowLink href="/saved">Manage</ArrowLink>}
          />

          <Metric
            icon={Send}
            label="Submissions"
            delay={120}
            value={submissions.length}
            footer={
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                {submissionSummary && (
                  <span className="tabular-nums">{submissionSummary}</span>
                )}
                <ArrowLink href="/submit">Submit an API</ArrowLink>
              </div>
            }
          />
        </div>

        {/* 3 + 4. A main column (projects, then activity) beside a side column.
          Every card is as tall as its content: no stretched, empty boxes.
          Explicit grid-cols-1 (minmax(0,1fr)): an implicit track would grow to
          fit unwrapped text (long project names) and push the page sideways. */}
        <div className="mt-3 grid grid-cols-1 items-start gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:gap-4">
            <Card delay={160} className="overflow-hidden">
              <CardHeader
                title="My projects"
                action={
                  projects.length > 0 && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {projectQuota.used} total
                    </span>
                  )
                }
              />
              <ProjectsTable
                projects={projects}
                total={projectQuota.used}
                canCreate={
                  projectQuota.limit === null ||
                  projectQuota.used < projectQuota.limit
                }
              />
            </Card>

            <Card delay={200}>
              <CardHeader title="Recent activity" />
              <ActivityFeed items={feed} now={now} />
            </Card>
          </div>

          {/* Side column: two up on tablets, stacked beside the main column on desktop. */}
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-1">
            <Card delay={240}>
              <CardHeader
                title="Favorites"
                action={
                  favorites.length > 0 && (
                    <ArrowLink href="/saved">View all</ArrowLink>
                  )
                }
              />
              {favorites.length === 0 ? (
                <div className="px-5 py-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    No favorites yet.
                  </p>
                  <Link
                    href="/explore"
                    className={cn(
                      "mt-1 inline-block text-sm font-medium text-sky-700 hover:underline dark:text-sky-300",
                      focusRing
                    )}
                  >
                    Browse the catalog
                  </Link>
                </div>
              ) : (
                // Two columns: six favorites in three short rows.
                <ul className="grid grid-cols-2 gap-x-1 p-2">
                  {favorites.map((api) => (
                    <li key={api.id} className="min-w-0">
                      <Link
                        href={`/api/${api.slug}`}
                        title={api.name}
                        className={cn(
                          "flex h-9 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-muted/60",
                          focusRing
                        )}
                      >
                        <ApiLogo
                          name={api.name}
                          logoUrl={api.logoUrl}
                          className="size-5 shrink-0 rounded-[5px]"
                        />
                        <span className="min-w-0 truncate text-sm">
                          {api.name}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card delay={280}>
              <CardHeader
                title="Developer defaults"
                action={
                  <ArrowLink href="/settings?tab=defaults">Edit</ArrowLink>
                }
              />
              <dl className="divide-y divide-slate-200/80 px-4 py-1 sm:px-5 dark:divide-zinc-800/80">
                <DefaultRow
                  icon={Code2}
                  label="Language"
                  value={languageLabel(profile.defaultLanguage)}
                />
                <DefaultRow
                  icon={Package}
                  label="Package manager"
                  value={pm?.label ?? null}
                />
                <DefaultRow
                  icon={Wallet}
                  label="Budget"
                  value={budgetLabel(budget)}
                  hint={BUDGET_OPTIONS.find((b) => b.value === budget)?.range}
                />
              </dl>
            </Card>

            <Card delay={320} className="md:col-span-2 lg:col-span-1">
              <CardHeader title="AI messages · last 14 days" />
              <div className="px-4 py-3 sm:px-5">
                <ActivityChart events={activity} />
              </div>
            </Card>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
