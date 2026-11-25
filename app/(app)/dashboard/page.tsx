import type { Metadata } from "next"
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

import { PlanPill, ProgressBar, relativeTime } from "@/components/account/plan-pill"
import { ApiLogo } from "@/components/app/api-logo"
import { Avatar } from "@/components/app/profile-menu"
import { ActivityChart } from "@/components/dashboard/activity-chart"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import { ProjectsTable } from "@/components/dashboard/projects-table"
import {
  getActivityFeed,
  getAiActivity,
  getProfile,
  getRecentChats,
  getSavedApis,
  getSavedCount,
  getSubmissions,
  withProfile,
} from "@/lib/account/queries"
import {
  BUDGET_OPTIONS,
  budgetLabel,
  languageLabel,
  packageManagerInfo,
} from "@/lib/ai/context"
import { getUsage, getUserPlan } from "@/lib/ai/plan"
import { requireUser } from "@/lib/auth/dal"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your API Finder account: AI projects, usage, favorites and defaults.",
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
  fill = false,
}: {
  children: ReactNode
  className?: string
  delay?: number
  /** Desktop: stretch to the grid cell; the CardBody scrolls inside. */
  fill?: boolean
}) {
  return (
    <section
      className={cn(
        "rounded-xl border bg-card",
        fill && "lg:flex lg:min-h-0 lg:flex-col lg:overflow-hidden",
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

/** Card content that scrolls inside a `fill` card on desktop. */
function CardBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain", className)}>
      {children}
    </div>
  )
}

function CardHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className={cn("flex h-11 shrink-0 items-center justify-between gap-3 border-b px-5", hairline)}>
      <h2 className="text-[13px] font-semibold tracking-tight">{title}</h2>
      {action}
    </header>
  )
}

function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
        focusRing
      )}
    >
      {children}
      <ArrowRight aria-hidden="true" className="size-3 transition-transform group-hover:translate-x-0.5" />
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
    <Card className="flex flex-col p-4" delay={delay}>
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <MetricIcon aria-hidden="true" className="size-3.5" />
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-semibold tracking-tight tabular-nums">
        {value}
        {suffix && <span className="ml-1 text-sm font-normal text-muted-foreground">{suffix}</span>}
      </p>
      {children && <div className="mt-2">{children}</div>}
      {footer && <div className="mt-auto pt-2.5 text-xs text-muted-foreground">{footer}</div>}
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
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="flex items-center gap-2 text-xs text-muted-foreground">
        <RowIcon aria-hidden="true" className="size-3.5" />
        {label}
      </dt>
      <dd className="text-right text-sm">
        {value ? (
          <>
            <span className="font-medium">{value}</span>
            {hint && <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">{hint}</span>}
          </>
        ) : (
          <span className="text-muted-foreground">Not set</span>
        )}
      </dd>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Page
// -----------------------------------------------------------------------------

const PROJECT_LIST_LIMIT = 20

export default async function DashboardPage() {
  const user = await requireUser("/dashboard")
  const [profile, plan, projects, favorites, savedCount, submissions, activity, feed] =
    await Promise.all([
      getProfile(),
      getUserPlan(),
      getRecentChats(PROJECT_LIST_LIMIT),
      getSavedApis(5),
      getSavedCount(),
      getSubmissions(),
      getAiActivity(14),
      getActivityFeed(12),
    ])
  const usage = await getUsage(plan)

  const viewer = withProfile(user, profile)
  const free = plan === "explorer"
  // eslint-disable-next-line react-hooks/purity -- server component, rendered per request
  const now = Date.now()
  const { projects: projectQuota, daily } = usage

  const pending = submissions.filter((s) => s.status === "pending").length
  const approved = submissions.filter((s) => s.status === "approved").length
  const rejected = submissions.filter((s) => s.status === "rejected").length
  const submissionSummary = [
    pending && `${pending} Pending`,
    approved && `${approved} Approved`,
    rejected && `${rejected} Rejected`,
  ]
    .filter(Boolean)
    .join(" · ")

  const pm = packageManagerInfo(profile.defaultLanguage, profile.defaultPackageManager)
  const budget = profile.defaultBudget

  return (
    // Desktop: exactly one screen tall under the 4rem navbar, so the page
    // never scrolls; long lists scroll inside their cards. Smaller screens
    // keep the natural stacked flow.
    <div className="mx-auto flex w-full max-w-7xl flex-col px-4 pb-10 sm:px-6 lg:h-[calc(100svh-4rem)] lg:overflow-hidden lg:pb-5">
      {/* 1. Profile & plan */}
      <header className="flex shrink-0 flex-col gap-4 pt-6 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <Avatar
            user={viewer}
            className="size-12 shrink-0 text-base ring-1 ring-slate-200/80 dark:ring-zinc-800/80"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-xl font-semibold tracking-tight">
                {viewer.name ?? "Your dashboard"}
              </h1>
              <PlanPill plan={plan} />
            </div>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {profile.username ? `@${profile.username} · ` : ""}
              {viewer.email}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {free && (
            <Link
              href="/pricing"
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/5 px-3 text-sm font-medium text-sky-700 transition-colors hover:bg-sky-500/10 dark:text-sky-300",
                focusRing
              )}
            >
              <Crown aria-hidden="true" className="size-4" />
              Upgrade to Pro
            </Link>
          )}
          <Link
            href="/settings"
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium transition-colors hover:bg-muted",
              hairline,
              focusRing
            )}
          >
            <Settings aria-hidden="true" className="size-4" />
            Settings
          </Link>
          <Link
            href="/ai"
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors hover:bg-sky-400",
              focusRing
            )}
          >
            <Plus aria-hidden="true" className="size-4" />
            New AI Project
          </Link>
        </div>
      </header>

      {/* 2. Usage & account */}
      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          icon={FolderKanban}
          label="AI projects"
          delay={0}
          value={projectQuota.limit !== null ? projectQuota.used : "Unlimited"}
          suffix={projectQuota.limit !== null ? `/ ${projectQuota.limit}` : undefined}
          footer={
            projectQuota.limit !== null
              ? projectQuota.used >= projectQuota.limit
                ? "Limit reached"
                : `${projectQuota.limit - projectQuota.used} free slot${projectQuota.limit - projectQuota.used === 1 ? "" : "s"} left`
              : `${projectQuota.used} saved`
          }
        >
          {projectQuota.limit !== null && (
            <ProgressBar value={projectQuota.used} max={projectQuota.limit} label="AI projects used" />
          )}
        </Metric>

        <Metric
          icon={MessageSquare}
          label="Daily AI messages"
          delay={40}
          value={daily.limit !== null ? daily.remaining : "Unlimited"}
          suffix={daily.limit !== null ? `/ ${daily.limit} left today` : undefined}
          footer={
            daily.limit !== null
              ? daily.resetAt && daily.used > 0
                ? `Rolling 24h · next back ${relativeTime(daily.resetAt, now)}`
                : "Resets on a rolling 24h window"
              : "No daily cap on your plan"
          }
        >
          {daily.limit !== null && (
            <ProgressBar value={daily.used} max={daily.limit} label="Daily AI messages used" />
          )}
        </Metric>

        <Metric
          icon={Bookmark}
          label="Saved APIs"
          delay={80}
          value={savedCount}
          footer={<ArrowLink href="/saved">Manage Saved</ArrowLink>}
        />

        <Metric
          icon={Send}
          label="API submissions"
          delay={120}
          value={submissions.length}
          footer={
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="tabular-nums">{submissionSummary || "None yet"}</span>
              <ArrowLink href="/submit">Submit API</ArrowLink>
            </div>
          }
        />
      </div>

      {/* 3 + 4. Projects, activity and the side column.
          lg: projects over activity | side.  xl: projects | activity | side. */}
      <div className="mt-4 grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_300px] xl:grid-rows-[minmax(0,1fr)]">
        <Card fill delay={160} className="lg:col-start-1 lg:row-start-1">
          <CardHeader
            title="My Projects"
            action={
              projects.length > 0 && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {projectQuota.used} project{projectQuota.used === 1 ? "" : "s"}
                </span>
              )
            }
          />
          <CardBody>
            <ProjectsTable
              projects={projects}
              total={projectQuota.used}
              canCreate={projectQuota.limit === null || projectQuota.used < projectQuota.limit}
            />
          </CardBody>
        </Card>

        <Card
          fill
          delay={200}
          className="lg:col-start-1 lg:row-start-2 xl:col-start-2 xl:row-start-1"
        >
          <CardHeader title="Recent activity" />
          <CardBody>
            <ActivityFeed items={feed} now={now} />
          </CardBody>
        </Card>

        <div className="flex flex-col gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:min-h-0 xl:col-start-3 xl:row-span-1">
          <Card delay={240} className="shrink-0">
            <CardHeader
              title="Favorites"
              action={favorites.length > 0 && <ArrowLink href="/saved">View all</ArrowLink>}
            />
            {favorites.length === 0 ? (
              <div className="px-5 py-5 text-center">
                <p className="text-sm text-muted-foreground">No favorites yet.</p>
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
              <ul className="py-1.5">
                {favorites.map((api) => (
                  <li key={api.id}>
                    <Link
                      href={`/api/${api.slug}`}
                      className={cn(
                        "group flex items-center gap-2.5 px-5 py-1 transition-colors hover:bg-muted/40",
                        focusRing,
                        "focus-visible:ring-inset"
                      )}
                    >
                      <ApiLogo name={api.name} logoUrl={api.logoUrl} className="size-5 rounded-[5px]" />
                      <span className="min-w-0 flex-1 truncate text-sm">{api.name}</span>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card delay={280} className="shrink-0">
            <CardHeader
              title="Developer defaults"
              action={<ArrowLink href="/settings?tab=defaults">Edit</ArrowLink>}
            />
            <div className="px-5 py-1">
              <dl className="divide-y divide-slate-200/80 dark:divide-zinc-800/80">
                <DefaultRow icon={Code2} label="Language" value={languageLabel(profile.defaultLanguage)} />
                <DefaultRow icon={Package} label="Package manager" value={pm?.label ?? null} />
                <DefaultRow
                  icon={Wallet}
                  label="Budget tier"
                  value={budgetLabel(budget)}
                  hint={BUDGET_OPTIONS.find((b) => b.value === budget)?.range}
                />
              </dl>
            </div>
          </Card>

          <Card fill delay={320} className="lg:flex-1">
            <CardHeader title="Messages sent · 14 days" />
            <CardBody className="px-5 pt-3 pb-3.5">
              <ActivityChart events={activity} compact />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
