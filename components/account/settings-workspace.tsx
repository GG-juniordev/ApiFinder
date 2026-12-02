"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "motion/react"
import { useTheme } from "next-themes"
import {
  AlertTriangle,
  Check,
  Code2,
  CreditCard,
  KeyRound,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Sun,
  Trash2,
  User,
  Users,
} from "lucide-react"
import { toast } from "sonner"

import { AnimatedTabs } from "@/components/account/animated-tabs"
import {
  Field,
  FormSection,
  ToggleChip,
  inputClasses,
  primaryButton,
  secondaryButton,
} from "@/components/account/form"
import { PlanPill, ProgressBar } from "@/components/account/plan-pill"
import { Avatar } from "@/components/app/profile-menu"
import { SubmitButton } from "@/components/billing/submit-button"
import { SoonBadge } from "@/components/pricing/plan-features"
import { Modal } from "@/components/ui/modal"
import {
  deleteAccount,
  updateDefaults,
  updateProfile,
} from "@/lib/account/actions"
import { fieldErrors, profileSchema } from "@/lib/account/schemas"
import type { Profile } from "@/lib/account/types"
import {
  AI_LANGUAGES,
  BUDGET_OPTIONS,
  packageManagersFor,
  withPackageManager,
  type ChatContext,
} from "@/lib/ai/context"
import type { Usage } from "@/lib/ai/plan"
import { logout } from "@/lib/auth/actions"
import { openBillingPortal } from "@/lib/billing/actions"
import { checkoutPath } from "@/lib/billing/plans"
import type { Billing } from "@/lib/billing/queries"
import { PLANS, priceFor, type PlanId } from "@/lib/pricing"
import { cn } from "@/lib/utils"

export type SettingsTab = "profile" | "defaults" | "billing" | "account"

const TABS: { value: SettingsTab; label: string; icon: typeof User }[] = [
  { value: "profile", label: "Profile", icon: User },
  { value: "defaults", label: "Developer defaults", icon: Code2 },
  { value: "billing", label: "Billing & plan", icon: CreditCard },
  { value: "account", label: "Appearance & account", icon: Palette },
]

const noSubscribe = () => () => {}

export function SettingsWorkspace({
  email,
  authName,
  authAvatarUrl,
  profile,
  plan,
  modelLabel,
  usage,
  billing,
  portalError,
  team,
  deletion,
  initialTab,
  passwordUpdated,
  planChanged = false,
}: {
  /** Just switched plan or billing period (from /checkout). */
  planChanged?: boolean
  email: string | null
  authName: string | null
  authAvatarUrl: string | null
  profile: Profile
  plan: PlanId
  modelLabel: string
  usage: Usage
  billing: Billing
  portalError: boolean
  team: BillingTeam
  /** What else deleting the account affects (shown in the confirm dialog). */
  deletion: DeletionImpact
  initialTab: SettingsTab
  passwordUpdated: boolean
}) {
  const [tab, setTabState] = useState<SettingsTab>(initialTab)
  const reduceMotion = useReducedMotion()

  function setTab(next: SettingsTab) {
    setTabState(next)
    const url = new URL(window.location.href)
    url.searchParams.delete("password")
    if (next === "profile") url.searchParams.delete("tab")
    else url.searchParams.set("tab", next)
    window.history.replaceState(null, "", url)
  }

  const announced = useRef(false)
  useEffect(() => {
    if (announced.current) return
    if (passwordUpdated) {
      announced.current = true
      toast.success("Your password was updated.")
    } else if (planChanged) {
      announced.current = true
      toast.success("Your plan was changed. The new price applies right away.")
      // Don't repeat the toast on refresh.
      const url = new URL(window.location.href)
      url.searchParams.delete("billing")
      window.history.replaceState(null, "", url)
    }
  }, [passwordUpdated, planChanged])

  return (
    <div className="grid gap-8 md:grid-cols-[200px_minmax(0,1fr)] lg:gap-12">
      {/* Mobile: tabs */}
      <AnimatedTabs
        label="Settings sections"
        value={tab}
        onChange={setTab}
        items={TABS.map((t) => ({ value: t.value, label: t.label }))}
        className="md:hidden"
      />

      {/* Desktop: sub-navigation */}
      <nav aria-label="Settings sections" className="hidden md:block">
        <ul className="sticky top-24 space-y-0.5">
          {TABS.map(({ value, label, icon: TabIcon }) => {
            const active = tab === value
            return (
              <li key={value}>
                <button
                  type="button"
                  onClick={() => setTab(value)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    active
                      ? "font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="settings-nav"
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-lg bg-muted"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 520, damping: 42 }
                      }
                    />
                  )}
                  <TabIcon
                    aria-hidden="true"
                    className={cn(
                      "size-4",
                      active ? "text-sky-500" : "opacity-70"
                    )}
                  />
                  {label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="min-w-0 space-y-6">
        {tab === "profile" && (
          <ProfileSection
            email={email}
            authName={authName}
            authAvatarUrl={authAvatarUrl}
            profile={profile}
          />
        )}
        {tab === "defaults" && <DefaultsSection profile={profile} />}
        {tab === "billing" && (
          <BillingSection
            plan={plan}
            modelLabel={modelLabel}
            usage={usage}
            billing={billing}
            portalError={portalError}
            team={team}
          />
        )}
        {tab === "account" && <AccountSection deletion={deletion} />}
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Profile
// -----------------------------------------------------------------------------

function ProfileSection({
  email,
  authName,
  authAvatarUrl,
  profile,
}: {
  email: string | null
  authName: string | null
  authAvatarUrl: string | null
  profile: Profile
}) {
  const router = useRouter()
  const initial = {
    displayName: profile.displayName ?? authName ?? "",
    username: profile.username ?? "",
    avatarUrl: profile.avatarUrl ?? "",
  }
  const [saved, setSaved] = useState(initial)
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState<
    Partial<Record<keyof typeof initial, string>>
  >({})
  const [pending, startTransition] = useTransition()
  const dirty = JSON.stringify(form) !== JSON.stringify(saved)

  const previewAvatar = /^https:\/\/\S+$/i.test(form.avatarUrl)
    ? form.avatarUrl
    : form.avatarUrl
      ? null
      : authAvatarUrl

  function save(event: React.FormEvent) {
    event.preventDefault()
    const parsed = profileSchema.safeParse(form)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      toast.error("Check the highlighted fields.")
      return
    }
    startTransition(async () => {
      const result = await updateProfile(form)
      if (!result.ok) {
        setErrors(result.fields ?? {})
        toast.error(result.error)
        return
      }
      setErrors({})
      const next = { ...parsed.data }
      setForm(next)
      setSaved(next)
      toast.success("Profile saved.")
      router.refresh()
    })
  }

  return (
    <form onSubmit={save} noValidate>
      <FormSection
        title="Profile"
        description="How you appear across API Finder."
        footer={
          <>
            {dirty && (
              <button
                type="button"
                onClick={() => {
                  setForm(saved)
                  setErrors({})
                }}
                className={secondaryButton}
              >
                Discard
              </button>
            )}
            <button
              type="submit"
              disabled={!dirty || pending}
              className={primaryButton}
            >
              {pending && (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              )}
              Save changes
            </button>
          </>
        }
      >
        <div className="flex items-center gap-4">
          <Avatar
            key={previewAvatar ?? "initials"}
            user={{
              id: "preview",
              email,
              name: form.displayName || authName,
              avatarUrl: previewAvatar,
            }}
            className="size-16 text-xl ring-1 ring-border"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {form.displayName || authName || "Your name"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {form.username ? `@${form.username}` : email}
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Display name" error={errors.displayName}>
            {(a) => (
              <input
                {...a}
                value={form.displayName}
                onChange={(e) =>
                  setForm({ ...form, displayName: e.target.value })
                }
                autoComplete="name"
                maxLength={80}
                className={inputClasses}
              />
            )}
          </Field>
          <Field
            label="Username"
            optional
            hint="Lowercase letters, numbers and underscores."
            error={errors.username}
          >
            {(a) => (
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                  @
                </span>
                <input
                  {...a}
                  value={form.username}
                  onChange={(e) =>
                    setForm({ ...form, username: e.target.value.toLowerCase() })
                  }
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={30}
                  className={cn(inputClasses, "pl-7")}
                />
              </div>
            )}
          </Field>
        </div>
        <Field
          label="Avatar URL"
          optional
          hint={
            authAvatarUrl
              ? "Leave empty to use your sign-in provider's picture."
              : "An https:// image URL. Leave empty for initials."
          }
          error={errors.avatarUrl}
        >
          {(a) => (
            <input
              {...a}
              type="url"
              inputMode="url"
              value={form.avatarUrl}
              onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
              placeholder="https://…"
              className={inputClasses}
            />
          )}
        </Field>
        <Field label="Email" hint="Your sign-in email can't be changed here.">
          {(a) => (
            <input
              {...a}
              value={email ?? ""}
              readOnly
              disabled
              className={inputClasses}
            />
          )}
        </Field>
      </FormSection>
    </form>
  )
}

// -----------------------------------------------------------------------------
// Developer defaults
// -----------------------------------------------------------------------------

function DefaultsSection({ profile }: { profile: Profile }) {
  const initial: ChatContext = withPackageManager({
    language: profile.defaultLanguage,
    packageManager: profile.defaultPackageManager,
    budget: profile.defaultBudget,
  })
  const [saved, setSaved] = useState(initial)
  const [value, setValue] = useState(initial)
  const [pending, startTransition] = useTransition()
  const dirty = JSON.stringify(value) !== JSON.stringify(saved)
  const managers = packageManagersFor(value.language)
  const budgetId = useId()

  function save() {
    startTransition(async () => {
      const result = await updateDefaults(value)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setSaved(value)
      toast.success("Defaults saved. New AI chats will start with them.")
    })
  }

  return (
    <FormSection
      title="Developer defaults"
      description="Pre-selected whenever you start a new AI project chat, so recommendations, install commands and code match your stack from the first message."
      footer={
        <>
          {dirty && (
            <button
              type="button"
              onClick={() => setValue(saved)}
              className={secondaryButton}
            >
              Discard
            </button>
          )}
          <button
            type="button"
            onClick={save}
            disabled={!dirty || pending}
            className={primaryButton}
          >
            {pending && (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            )}
            Save defaults
          </button>
        </>
      }
    >
      <div>
        <p className="mb-1.5 text-sm font-medium">Programming language</p>
        <div
          role="group"
          aria-label="Programming language"
          className="flex flex-wrap gap-1.5"
        >
          {AI_LANGUAGES.map((lang) => (
            <ToggleChip
              key={lang.value}
              selected={value.language === lang.value}
              onClick={() =>
                setValue(
                  withPackageManager({
                    ...value,
                    language: value.language === lang.value ? null : lang.value,
                    packageManager: null,
                  })
                )
              }
            >
              {lang.label}
            </ToggleChip>
          ))}
        </div>
      </div>

      {managers.length > 0 && (
        <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1">
          <p className="mb-1.5 text-sm font-medium">Package manager</p>
          <div
            role="group"
            aria-label="Package manager"
            className="flex flex-wrap gap-1.5"
          >
            {managers.map((pm) => (
              <ToggleChip
                key={pm.id}
                selected={value.packageManager === pm.id}
                onClick={() => setValue({ ...value, packageManager: pm.id })}
              >
                <span className="font-display">{pm.label}</span>
              </ToggleChip>
            ))}
          </div>
        </div>
      )}

      <fieldset>
        <legend id={budgetId} className="mb-1.5 text-sm font-medium">
          Budget tier
        </legend>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {BUDGET_OPTIONS.map((option) => {
            const selected = value.budget === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  setValue({ ...value, budget: selected ? null : option.value })
                }
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  selected
                    ? "border-sky-500/60 bg-sky-500/5"
                    : "hover:border-foreground/25"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-full border-2",
                    selected ? "border-sky-500" : "border-muted-foreground/40"
                  )}
                >
                  {selected && (
                    <span className="size-1.5 rounded-full bg-sky-500" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">{option.label}</span>
                    <span className="font-display text-xs text-muted-foreground tabular-nums">
                      {option.range}
                    </span>
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {option.description}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>
    </FormSection>
  )
}

// -----------------------------------------------------------------------------
// Billing & plan
// -----------------------------------------------------------------------------

function UsageRow({
  label,
  used,
  limit,
  unit,
}: {
  label: string
  used: number
  limit: number | null
  unit: string
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {limit === null ? (
            <>
              <span className="font-medium text-foreground">{used}</span> {unit}{" "}
              · Unlimited
            </>
          ) : (
            <>
              <span className="font-medium text-foreground">{used}</span> /{" "}
              {limit} {unit}
            </>
          )}
        </span>
      </div>
      {limit !== null && (
        <div className="mt-2">
          <ProgressBar value={used} max={limit} label={label} />
        </div>
      )}
    </div>
  )
}

// UTC + fixed locale so server and client render the same date.
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  })

function billingStatus(
  billing: Billing,
  free: boolean
): { text: string; tone: "muted" | "warning" } | null {
  if (free || !billing.hasSubscription) return null
  if (billing.status === "past_due" || billing.status === "unpaid") {
    return {
      text: "Your last payment failed. Update your card in the billing portal to keep your plan.",
      tone: "warning",
    }
  }
  if (billing.cancelAt) {
    return {
      text: `Cancels on ${formatDate(billing.cancelAt)}. You keep every feature until then.`,
      tone: "warning",
    }
  }
  if (billing.periodEnd) {
    return {
      text: `${billing.status === "trialing" ? "Trial ends" : "Renews"} on ${formatDate(billing.periodEnd)}.`,
      tone: "muted",
    }
  }
  return null
}

/**
 * The user's team for the billing card: `viaSeat` when their Team plan comes
 * from someone else's subscription (a seat), not their own.
 */
export type BillingTeam = {
  name: string | null
  viaSeat: boolean
} | null

function BillingSection({
  plan,
  modelLabel,
  usage,
  billing,
  portalError,
  team,
}: {
  plan: PlanId
  modelLabel: string
  usage: Usage
  billing: Billing
  portalError: boolean
  team: BillingTeam
}) {
  const details = PLANS.find((p) => p.id === plan) ?? PLANS[0]
  const free = plan === "explorer"
  const viaSeat = Boolean(team?.viaSeat)
  const cycle = billing.cycle ?? "monthly"
  const { perMonth, billedYearly } = priceFor(details, cycle)
  const status = viaSeat ? null : billingStatus(billing, free)

  return (
    <>
      <FormSection
        title="Current plan"
        footer={
          <>
            {portalError && (
              <span role="alert" className="mr-auto text-xs text-destructive">
                Couldn&apos;t open the billing portal. Please try again.
              </span>
            )}
            {viaSeat ? (
              <>
                <span className="mr-auto text-xs text-muted-foreground">
                  Included with your seat on {team?.name ?? "your team"}. The
                  team owner manages billing.
                </span>
                <Link href="/team" className={primaryButton}>
                  <Users aria-hidden="true" className="size-4" />
                  Go to team
                </Link>
              </>
            ) : free ? (
              <>
                {/* Past subscribers can still reach invoices and receipts. */}
                {billing.hasCustomer && (
                  <form action={openBillingPortal}>
                    <SubmitButton
                      pendingLabel="Opening…"
                      className={secondaryButton}
                    >
                      Billing history
                    </SubmitButton>
                  </form>
                )}
                <Link href="/pricing" className={secondaryButton}>
                  Compare plans
                </Link>
                <Link
                  href={checkoutPath("pro", "monthly")}
                  className={primaryButton}
                >
                  Upgrade to Pro
                </Link>
              </>
            ) : billing.hasCustomer ? (
              <>
                {plan === "team" && (
                  <Link href="/team" className={secondaryButton}>
                    <Users aria-hidden="true" className="size-4" />
                    {team ? "Manage team" : "Set up your team"}
                  </Link>
                )}
                {plan === "pro" && billing.hasSubscription && (
                  <Link
                    href={checkoutPath("team", cycle)}
                    className={secondaryButton}
                  >
                    <Users aria-hidden="true" className="size-4" />
                    Upgrade to Team
                  </Link>
                )}
                <form action={openBillingPortal}>
                  <SubmitButton
                    pendingLabel="Opening billing portal…"
                    className={primaryButton}
                  >
                    <CreditCard aria-hidden="true" className="size-4" />
                    Manage subscription
                  </SubmitButton>
                </form>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">
                This plan was set up by our team. Email{" "}
                <a
                  href="mailto:support@apifinder.app"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  support@apifinder.app
                </a>{" "}
                to change it.
              </span>
            )}
          </>
        }
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-lg font-semibold tracking-tight">
                {details.name}
              </h3>
              <PlanPill plan={plan} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {details.description}
            </p>
            {status && (
              <p
                className={cn(
                  "mt-2 text-sm",
                  status.tone === "warning"
                    ? "font-medium text-amber-700 dark:text-amber-300"
                    : "text-muted-foreground"
                )}
              >
                {status.text}
              </p>
            )}
          </div>
          <div className="text-right">
            {viaSeat ? (
              <p className="font-display text-2xl font-semibold tracking-tight">
                Included
              </p>
            ) : (
              <p className="font-display text-2xl font-semibold tracking-tight tabular-nums">
                ${perMonth}
                <span className="text-sm font-normal text-muted-foreground">
                  /mo
                </span>
              </p>
            )}
            {!free && !viaSeat && (
              <p className="text-xs text-muted-foreground">
                {cycle === "yearly"
                  ? `Billed $${billedYearly} yearly`
                  : "Billed monthly"}
              </p>
            )}
          </div>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {details.features.map((feature) => (
            <li key={feature.label} className="flex items-start gap-2 text-sm">
              <Check
                aria-hidden="true"
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  feature.soon ? "text-muted-foreground/60" : "text-sky-500"
                )}
              />
              <span
                className={cn(
                  "flex flex-wrap items-center gap-2",
                  feature.soon && "text-muted-foreground"
                )}
              >
                {feature.label}
                {feature.soon && <SoonBadge />}
              </span>
            </li>
          ))}
          {/* Only when the plan's own features don't already name the model. */}
          {!details.features.some((f) => f.label.includes(modelLabel)) && (
            <li className="flex items-start gap-2 text-sm">
              <Check
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-sky-500"
              />
              AI answers by Claude {modelLabel}
            </li>
          )}
        </ul>
      </FormSection>

      <FormSection
        title="Usage"
        description="AI Workspace limits on your plan."
      >
        <UsageRow
          label="Saved AI project chats"
          used={usage.projects.used}
          limit={usage.projects.limit}
          unit="projects"
        />
        <UsageRow
          label="AI messages (rolling 24h)"
          used={usage.daily.used}
          limit={usage.daily.limit}
          unit="messages"
        />
      </FormSection>
    </>
  )
}

// -----------------------------------------------------------------------------
// Appearance & account
// -----------------------------------------------------------------------------

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const

function ThemePreview({ mode }: { mode: "light" | "dark" | "system" }) {
  const pane = (dark: boolean) => (
    <div
      className={cn(
        "flex h-full flex-1 flex-col gap-1.5 p-2",
        dark ? "bg-zinc-950" : "bg-white"
      )}
    >
      <div
        className={cn(
          "h-1.5 w-1/2 rounded-full",
          dark ? "bg-zinc-700" : "bg-zinc-200"
        )}
      />
      <div
        className={cn(
          "h-1.5 w-3/4 rounded-full",
          dark ? "bg-zinc-800" : "bg-zinc-100"
        )}
      />
      <div className="mt-auto h-2.5 w-1/3 rounded bg-sky-500" />
    </div>
  )
  return (
    <div className="flex h-20 overflow-hidden rounded-lg ring-1 ring-border">
      {mode === "system" ? (
        <>
          {pane(false)}
          {pane(true)}
        </>
      ) : (
        pane(mode === "dark")
      )}
    </div>
  )
}

export type DeletionImpact = {
  /** Name of the team the user owns (deleting disbands it), if any. */
  ownedTeam: string | null
  /** A live Stripe subscription that will be cancelled immediately. */
  activeSubscription: boolean
}

function AccountSection({ deletion }: { deletion: DeletionImpact }) {
  const { theme, setTheme } = useTheme()
  // next-themes only knows the theme after mount.
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false
  )
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [loggingOut, startLogout] = useTransition()

  return (
    <>
      <FormSection
        title="Appearance"
        description="Choose how API Finder looks to you."
      >
        <div
          role="radiogroup"
          aria-label="Theme"
          className="grid gap-3 sm:grid-cols-3"
        >
          {THEMES.map(({ value, label, icon: ThemeIcon }) => {
            const active = mounted && (theme ?? "system") === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(value)}
                className={cn(
                  "rounded-xl border p-2 text-left transition-[border-color,box-shadow] outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  active
                    ? "border-sky-500 ring-1 ring-sky-500"
                    : "hover:border-foreground/25"
                )}
              >
                <ThemePreview mode={value} />
                <span className="mt-2 flex items-center gap-2 px-1 text-sm font-medium">
                  <ThemeIcon
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                  {label}
                  {active && (
                    <Check
                      aria-hidden="true"
                      className="ml-auto size-4 text-sky-500"
                    />
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </FormSection>

      <FormSection title="Account">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Password</p>
            <p className="text-sm text-muted-foreground">
              Set a new password for email sign-in.
            </p>
          </div>
          <Link href="/reset-password" className={secondaryButton}>
            <KeyRound aria-hidden="true" className="size-4" />
            Change password
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
          <div>
            <p className="text-sm font-medium">Sign out</p>
            <p className="text-sm text-muted-foreground">
              End your session on this device.
            </p>
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => startLogout(() => logout())}
            className={secondaryButton}
          >
            {loggingOut ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <LogOut aria-hidden="true" className="size-4" />
            )}
            Log out
          </button>
        </div>
      </FormSection>

      <section className="rounded-2xl border border-destructive/30">
        <header className="border-b border-destructive/20 px-5 py-4 sm:px-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-destructive">
            <AlertTriangle aria-hidden="true" className="size-4" />
            Danger zone
          </h2>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
          <div className="max-w-md">
            <p className="text-sm font-medium">Delete account</p>
            <p className="text-sm text-muted-foreground">
              Permanently delete your account, project chats, saved APIs and
              submissions. This can&apos;t be undone.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-destructive/40 bg-background px-3 text-sm font-medium text-destructive transition-colors outline-none hover:bg-destructive hover:text-white focus-visible:ring-2 focus-visible:ring-destructive"
          >
            <Trash2 aria-hidden="true" className="size-4" />
            Delete account
          </button>
        </div>
      </section>

      <DeleteAccountDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        deletion={deletion}
      />
    </>
  )
}

function DeleteAccountDialog({
  open,
  onOpenChange,
  deletion,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  deletion: DeletionImpact
}) {
  const [text, setText] = useState("")
  const [pending, startTransition] = useTransition()
  const confirmed = text.trim() === "DELETE"

  function close(next: boolean) {
    if (pending) return
    if (!next) setText("")
    onOpenChange(next)
  }

  function confirm() {
    startTransition(async () => {
      const result = await deleteAccount(text)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success("Your account was deleted.")
      // Full reload on purpose: the session no longer exists, so no client
      // state (router cache, chrome) should survive.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/")
    })
  }

  return (
    <Modal
      open={open}
      onOpenChange={close}
      icon={
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertTriangle aria-hidden="true" className="size-5" />
        </span>
      }
      title="Delete your account?"
      description="This permanently deletes your account and everything in it: project chats, Project Stacks, saved APIs, submissions and settings."
      footer={
        <>
          <button
            type="button"
            onClick={() => close(false)}
            disabled={pending}
            className={secondaryButton}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={!confirmed || pending}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-destructive px-4 text-sm font-semibold text-white transition-colors outline-none hover:bg-destructive/90 focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:ring-offset-popover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending && (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            )}
            Delete account permanently
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (confirmed && !pending) confirm()
        }}
      >
        {(deletion.activeSubscription || deletion.ownedTeam) && (
          <ul className="mb-4 flex list-disc flex-col gap-1.5 rounded-lg border border-destructive/30 bg-destructive/5 py-3 pr-3 pl-7 text-sm">
            {deletion.activeSubscription && (
              <li>
                Your paid subscription is cancelled immediately. The rest of
                the current billing period isn&apos;t refunded.
              </li>
            )}
            {deletion.ownedTeam && (
              <li>
                Your team <span className="font-medium">{deletion.ownedTeam}</span>{" "}
                is disbanded: every member loses Team access and the stacks
                shared with it.
              </li>
            )}
          </ul>
        )}
        <label htmlFor="delete-confirm" className="text-sm">
          Type <span className="font-display font-semibold">DELETE</span> to
          confirm.
        </label>
        <input
          id="delete-confirm"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className={cn(inputClasses, "mt-2 font-display")}
        />
      </form>
    </Modal>
  )
}
