"use client"

import { useState, useSyncExternalStore, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  AlertTriangle,
  Check,
  Copy,
  Crown,
  Heart,
  HeartOff,
  Layers,
  Link2,
  Loader2,
  LogOut,
  Pencil,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  UserMinus,
  Users,
} from "lucide-react"

import {
  Field,
  FormSection,
  inputClasses,
  primaryButton,
  secondaryButton,
} from "@/components/account/form"
import { PageHeader } from "@/components/account/page-header"
import { ProgressBar, relativeTime } from "@/components/account/plan-pill"
import { Avatar } from "@/components/app/profile-menu"
import { ActionTooltip } from "@/components/explore/action-tooltip"
import { ApiCardView, cardActionClasses } from "@/components/explore/api-card"
import { GRID_CLASSES } from "@/components/explore/grid-skeleton"
import { SharedProjectCard } from "@/components/team/shared-project-card"
import { SharedStackPanel } from "@/components/team/shared-stack-panel"
import { Modal } from "@/components/ui/modal"
import { TEAM_SEATS } from "@/lib/pricing"
import {
  deleteTeam,
  leaveTeam,
  removeMember,
  renameTeam,
  resetInviteLink,
  setProjectShared,
  setTeamFavorite,
} from "@/lib/team/actions"
import type {
  ShareableProject,
  SharedProject,
  Team,
  TeamFavorite,
  TeamMember,
} from "@/lib/team/types"
import { cn } from "@/lib/utils"

const noSubscribe = () => () => {}

const dangerButton =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-destructive px-4 text-sm font-semibold text-white transition-colors outline-none hover:bg-destructive/90 focus-visible:ring-2 focus-visible:ring-destructive/50 disabled:cursor-not-allowed disabled:opacity-60"

/**
 * /team for someone with a seat: shared project stacks and team favorites
 * (main column), members, invite link and team settings (side column).
 */
export function TeamWorkspace({
  team,
  projects: serverProjects,
  favorites: serverFavorites,
  shareable,
}: {
  team: Team
  projects: SharedProject[]
  favorites: TeamFavorite[]
  /** The viewer's own projects with APIs that aren't shared yet. */
  shareable: ShareableProject[]
}) {
  const owner = team.role === "owner"
  const router = useRouter()
  // Server data with optimistic removals on top, so a refresh (after sharing
  // a project) brings in the new card without losing local changes.
  const [hiddenProjects, setHiddenProjects] = useState<Set<string>>(
    () => new Set()
  )
  const [hiddenFavorites, setHiddenFavorites] = useState<Set<string>>(
    () => new Set()
  )
  const projects = serverProjects.filter(
    (p) => !hiddenProjects.has(p.sessionId)
  )
  const favorites = serverFavorites.filter((f) => !hiddenFavorites.has(f.id))
  const [renameOpen, setRenameOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  // The stack open in the side panel (by id, so it follows refreshed data).
  const [openStack, setOpenStack] = useState<string | null>(null)
  const stackInPanel = projects.find((p) => p.sessionId === openStack) ?? null
  const canShare = team.planActive

  const toggle = (set: Set<string>, id: string, on: boolean) => {
    const next = new Set(set)
    if (on) next.add(id)
    else next.delete(id)
    return next
  }

  async function unshare(sessionId: string) {
    const result = await setProjectShared(sessionId, false)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setHiddenProjects((set) => toggle(set, sessionId, true))
    toast.success("Project no longer shared with the team.")
    // It becomes shareable again in the picker.
    router.refresh()
  }

  async function unfavorite(api: TeamFavorite) {
    setHiddenFavorites((set) => toggle(set, api.id, true))
    const result = await setTeamFavorite(api.id, false)
    if (!result.ok) {
      toast.error(result.error)
      setHiddenFavorites((set) => toggle(set, api.id, false))
      return
    }
    // Shared with the whole team: make it easy to take back.
    toast(`Removed ${api.name} from team favorites`, {
      duration: 8000,
      action: {
        label: "Undo",
        onClick: async () => {
          setHiddenFavorites((set) => toggle(set, api.id, false))
          const undo = await setTeamFavorite(api.id, true)
          if (!undo.ok) {
            setHiddenFavorites((set) => toggle(set, api.id, true))
            toast.error(undo.error)
          }
        },
      },
    })
  }

  const shareButton = canShare && (
    <button
      type="button"
      onClick={() => setShareOpen(true)}
      className={secondaryButton}
    >
      <Share2 aria-hidden="true" className="size-4 text-sky-500" />
      Share a project
    </button>
  )

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            <Users aria-hidden="true" className="size-3.5 text-sky-500" />
            Team · {team.members.length}/{TEAM_SEATS} seats
          </span>
        }
        title={
          <span className="inline-flex flex-wrap items-center gap-2">
            {team.name}
            {owner && (
              <button
                type="button"
                onClick={() => setRenameOpen(true)}
                aria-label="Rename team"
                className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <Pencil aria-hidden="true" className="size-4" />
              </button>
            )}
          </span>
        }
        description="Share project stacks and a list of favorite APIs with your team. Everyone with a seat gets the Team plan."
        actions={
          <Link href="/ai" className={cn(secondaryButton, "h-9")}>
            <Sparkles aria-hidden="true" className="size-4 text-sky-500" />
            New project
          </Link>
        }
      />

      {!team.planActive && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          <p>
            {owner ? (
              <>
                Your Team plan isn&apos;t active, so teammates don&apos;t get
                Team features and nobody can join or share.{" "}
                <Link
                  href="/settings?tab=billing"
                  className="font-semibold underline underline-offset-2"
                >
                  Renew in Settings → Billing
                </Link>
                .
              </>
            ) : (
              <>
                The team owner&apos;s Team plan isn&apos;t active. You can still
                see what&apos;s shared, but Team features are paused until they
                renew it.
              </>
            )}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-10">
        {/* ------------------------------- Main ------------------------------- */}
        <div className="flex min-w-0 flex-col gap-10">
          <section aria-labelledby="team-projects">
            <SectionTitle
              id="team-projects"
              icon={<Layers aria-hidden="true" className="size-4" />}
              title="Shared project stacks"
              count={projects.length}
              description="Stacks your teammates planned with the AI Architect, with install commands ready to copy."
              action={projects.length > 0 ? shareButton : null}
            />
            {projects.length === 0 ? (
              <EmptyState
                icon={<Layers aria-hidden="true" className="size-5" />}
                title="No shared stacks yet"
                body={
                  shareable.length > 0
                    ? "Share one of your AI Architect projects so the team sees its APIs, estimated cost and install commands."
                    : "Plan a project in the AI Architect and add APIs to its stack. Then share it here, or from the project's Project Stack panel."
                }
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    {canShare && shareable.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShareOpen(true)}
                        className={primaryButton}
                      >
                        <Share2 aria-hidden="true" className="size-4" />
                        <span>Share a project</span>
                      </button>
                    )}
                    <Link
                      href="/ai"
                      className={
                        shareable.length > 0 ? secondaryButton : primaryButton
                      }
                    >
                      <Sparkles aria-hidden="true" className="size-4" />
                      <span>
                        {shareable.length > 0
                          ? "New project"
                          : "Open AI Architect"}
                      </span>
                    </Link>
                  </div>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {projects.map((project) => (
                  <SharedProjectCard
                    key={project.sessionId}
                    project={project}
                    onOpen={setOpenStack}
                  />
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="team-favorites">
            <SectionTitle
              id="team-favorites"
              icon={<Heart aria-hidden="true" className="size-4" />}
              title="Team favorites"
              count={favorites.length}
              description="The APIs your team relies on. Anyone on the team can add or remove them."
            />
            {favorites.length === 0 ? (
              <EmptyState
                icon={<Heart aria-hidden="true" className="size-5" />}
                title="No team favorites yet"
                body={
                  <>
                    Open any API in the catalog and click{" "}
                    <span className="font-medium text-foreground">
                      Team favorite
                    </span>{" "}
                    to add it here.
                  </>
                }
                action={
                  <Link href="/explore" className={secondaryButton}>
                    Explore APIs
                  </Link>
                }
              />
            ) : (
              <div
                className={cn(GRID_CLASSES, "lg:grid-cols-2 xl:grid-cols-3")}
              >
                {favorites.map((api, index) => (
                  <ApiCardView
                    key={api.id}
                    api={api}
                    index={index}
                    meta={api.addedBy ? `Added by ${api.addedBy}` : undefined}
                    actions={
                      <>
                        <ActionTooltip label="Ask AI about this API">
                          <Link
                            href={`/ai?api=${encodeURIComponent(api.slug)}`}
                            aria-label={`Ask AI about ${api.name}`}
                            className={cn(
                              cardActionClasses,
                              "hover:text-sky-600 dark:hover:text-sky-300"
                            )}
                          >
                            <Sparkles aria-hidden="true" />
                          </Link>
                        </ActionTooltip>
                        <ActionTooltip label="Remove from team favorites">
                          <button
                            type="button"
                            onClick={() => void unfavorite(api)}
                            aria-label={`Remove ${api.name} from team favorites`}
                            className={cn(
                              cardActionClasses,
                              "group/unfav text-rose-500 hover:bg-destructive/10 hover:text-destructive"
                            )}
                          >
                            <Heart
                              aria-hidden="true"
                              className="fill-current group-hover/unfav:hidden"
                            />
                            <HeartOff
                              aria-hidden="true"
                              className="hidden group-hover/unfav:block"
                            />
                          </button>
                        </ActionTooltip>
                      </>
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ------------------------------- Side ------------------------------- */}
        <aside className="flex min-w-0 flex-col gap-6">
          <MembersCard team={team} />
          {owner && <InviteCard team={team} />}
          <DangerCard team={team} />
        </aside>
      </div>

      <ShareProjectModal
        open={shareOpen}
        onOpenChange={setShareOpen}
        projects={shareable}
        teamName={team.name}
      />

      <SharedStackPanel
        project={stackInPanel}
        open={openStack !== null}
        onOpenChange={(open) => !open && setOpenStack(null)}
        canEdit={team.planActive}
        isTeamOwner={owner}
        onUnshare={unshare}
      />

      <RenameModal
        // Remounts on open, so the field starts from the current name.
        key={renameOpen ? "open" : "closed"}
        open={renameOpen}
        onOpenChange={setRenameOpen}
        current={team.name}
      />
    </>
  )
}

// -----------------------------------------------------------------------------
// Pieces
// -----------------------------------------------------------------------------

function SectionTitle({
  id,
  icon,
  title,
  count,
  description,
  action,
}: {
  id: string
  icon: React.ReactNode
  title: string
  count: number
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2
          id={id}
          className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
            {icon}
          </span>
          {title}
          <span className="rounded-full bg-muted px-2 py-0.5 font-display text-xs font-medium text-muted-foreground tabular-nums">
            {count}
          </span>
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  )
}

/**
 * Pick one of your own projects (with APIs in its stack) and share it with
 * the team in one click. The page refreshes so its card shows up.
 */
function ShareProjectModal({
  open,
  onOpenChange,
  projects,
  teamName,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: ShareableProject[]
  teamName: string
}) {
  const [sharing, setSharing] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function share(project: ShareableProject) {
    setSharing(project.id)
    startTransition(async () => {
      const result = await setProjectShared(project.id, true)
      if (!result.ok) {
        toast.error(result.error)
        setSharing(null)
        return
      }
      toast.success(`${project.title} is now shared with ${teamName}.`)
      router.refresh()
      setSharing(null)
      // Close once there's nothing left to share.
      if (projects.length <= 1) onOpenChange(false)
    })
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !pending && onOpenChange(next)}
      title="Share a project with your team"
      description={`Teammates see its APIs, estimated cost and install commands. You can stop sharing at any time.`}
      icon={
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
          <Share2 aria-hidden="true" className="size-4" />
        </span>
      }
      footer={
        <Link href="/ai" className={secondaryButton}>
          <Sparkles aria-hidden="true" className="size-4 text-sky-500" />
          <span>New project</span>
        </Link>
      }
    >
      {projects.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
          All your projects with APIs are already shared. Plan a new one in the
          AI Architect to share more.
        </p>
      ) : (
        <ul className="-mx-1 divide-y">
          {projects.map((project) => (
            <li
              key={project.id}
              className="flex items-center gap-3 px-1 py-2.5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Layers aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{project.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {project.stackCount} API{project.stackCount === 1 ? "" : "s"}
                  {project.language && ` · ${project.language}`}
                  {" · "}
                  <time dateTime={project.updatedAt} suppressHydrationWarning>
                    {relativeTime(project.updatedAt)}
                  </time>
                </p>
              </div>
              <button
                type="button"
                onClick={() => share(project)}
                disabled={pending}
                className={cn(primaryButton, "h-8 px-3 text-xs")}
              >
                {sharing === project.id ? (
                  <Loader2
                    aria-hidden="true"
                    className="size-3.5 animate-spin"
                  />
                ) : (
                  <Share2 aria-hidden="true" className="size-3.5" />
                )}
                <span>Share</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode
  title: string
  body: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card/50 px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
        {icon}
      </span>
      <p className="mt-4 font-display text-sm font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">
        {body}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

function MembersCard({ team }: { team: Team }) {
  const owner = team.role === "owner"
  const [toRemove, setToRemove] = useState<TeamMember | null>(null)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function confirmRemove() {
    if (!toRemove) return
    const member = toRemove
    startTransition(async () => {
      const result = await removeMember(member.userId)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(`${member.name} was removed from the team.`)
      setToRemove(null)
      router.refresh()
    })
  }

  return (
    <FormSection
      title="Members"
      description={`${team.members.length} of ${TEAM_SEATS} seats used`}
    >
      <ProgressBar
        value={team.members.length}
        max={TEAM_SEATS}
        label="Seats used"
      />
      <ul className="-my-1 divide-y">
        {team.members.map((member) => (
          <li key={member.userId} className="flex items-center gap-3 py-2.5">
            <Avatar
              user={{
                id: member.userId,
                name: member.name,
                email: member.email,
                avatarUrl: member.avatarUrl,
              }}
              className="size-8 shrink-0 text-xs"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                <span className="truncate">{member.name}</span>
                {member.isYou && (
                  <span className="shrink-0 text-xs font-normal text-muted-foreground">
                    (you)
                  </span>
                )}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {member.role === "owner" ? (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                    <Crown aria-hidden="true" className="size-3" />
                    Owner
                  </span>
                ) : (
                  (member.email ?? "Member")
                )}
              </p>
            </div>
            {owner && member.role === "member" && (
              <ActionTooltip label="Remove from team">
                <button
                  type="button"
                  onClick={() => setToRemove(member)}
                  aria-label={`Remove ${member.name} from the team`}
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <UserMinus aria-hidden="true" className="size-4" />
                </button>
              </ActionTooltip>
            )}
          </li>
        ))}
        {/* Free seats, so the limit is visible at a glance. */}
        {Array.from(
          { length: Math.max(0, TEAM_SEATS - team.members.length) },
          (_, i) => (
            <li
              key={`free-${i}`}
              className="flex items-center gap-3 py-2.5 text-sm text-muted-foreground"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed">
                <Users aria-hidden="true" className="size-3.5" />
              </span>
              Open seat
            </li>
          )
        )}
      </ul>

      <Modal
        open={toRemove !== null}
        onOpenChange={(open) => !open && !pending && setToRemove(null)}
        title={`Remove ${toRemove?.name ?? "this member"}?`}
        description="They lose the Team plan right away, and the stacks they shared stop being shared. You can invite them again later."
        footer={
          <>
            <button
              type="button"
              onClick={() => setToRemove(null)}
              disabled={pending}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmRemove}
              disabled={pending}
              className={dangerButton}
            >
              {pending && (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              )}
              <span>Remove member</span>
            </button>
          </>
        }
      />
    </FormSection>
  )
}

function InviteCard({ team }: { team: Team }) {
  const origin = useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => ""
  )
  const [token, setToken] = useState(team.inviteToken)
  const [copied, setCopied] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const full = team.members.length >= TEAM_SEATS
  const link = token && origin ? `${origin}/team/join/${token}` : ""

  async function copy() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      toast.success("Invite link copied.")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Couldn't copy. Select the link and copy it instead.")
    }
  }

  function reset() {
    startTransition(async () => {
      const result = await resetInviteLink()
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setToken(result.data)
      setResetOpen(false)
      toast.success("New invite link created. The old one no longer works.")
    })
  }

  return (
    <FormSection
      title="Invite teammates"
      description={
        full
          ? "Every seat is taken. Remove a member to invite someone new."
          : "Anyone with this link can join while there are open seats."
      }
      footer={
        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="mr-auto inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <RefreshCw aria-hidden="true" className="size-3.5" />
          Reset link
        </button>
      }
    >
      <Field label="Invite link">
        {(props) => (
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Link2
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                {...props}
                readOnly
                value={link || "Loading…"}
                onFocus={(e) => e.currentTarget.select()}
                className={cn(inputClasses, "pl-9 font-display text-xs")}
              />
            </div>
            <button
              type="button"
              onClick={() => void copy()}
              disabled={!link || full}
              className={cn(primaryButton, "px-3")}
            >
              {copied ? (
                <Check aria-hidden="true" className="size-4" />
              ) : (
                <Copy aria-hidden="true" className="size-4" />
              )}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        )}
      </Field>

      <Modal
        open={resetOpen}
        onOpenChange={(open) => !pending && setResetOpen(open)}
        title="Reset the invite link?"
        description="Links you've already shared stop working. People who already joined keep their seats."
        footer={
          <>
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              disabled={pending}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={pending}
              className={primaryButton}
            >
              {pending && (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              )}
              <span>Reset link</span>
            </button>
          </>
        }
      />
    </FormSection>
  )
}

function DangerCard({ team }: { team: Team }) {
  const owner = team.role === "owner"
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function confirm() {
    startTransition(async () => {
      const result = owner ? await deleteTeam() : await leaveTeam()
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(owner ? "Team deleted." : `You left ${team.name}.`)
      setOpen(false)
      router.refresh()
    })
  }

  return (
    <section className="rounded-2xl border border-destructive/25 bg-card px-5 py-4 sm:px-6">
      <h2 className="text-sm font-semibold tracking-tight">
        {owner ? "Delete team" : "Leave team"}
      </h2>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {owner
          ? "Removes every seat, shared stack and team favorite. Your own subscription isn't affected."
          : "You lose the Team plan and your shared stacks stop being shared."}
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          secondaryButton,
          "mt-3 border-destructive/40 text-destructive hover:bg-destructive/10"
        )}
      >
        {owner ? (
          <Trash2 aria-hidden="true" className="size-4" />
        ) : (
          <LogOut aria-hidden="true" className="size-4" />
        )}
        <span>{owner ? "Delete team" : "Leave team"}</span>
      </button>
      <Modal
        open={open}
        onOpenChange={(next) => !pending && setOpen(next)}
        title={owner ? `Delete ${team.name}?` : `Leave ${team.name}?`}
        description={
          owner
            ? `All ${team.members.length} members lose their seats right away. This can't be undone.`
            : "You can rejoin later with a new invite link, if a seat is free."
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={pending}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={pending}
              className={dangerButton}
            >
              {pending && (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              )}
              <span>{owner ? "Delete team" : "Leave team"}</span>
            </button>
          </>
        }
      />
    </section>
  )
}

function RenameModal({
  open,
  onOpenChange,
  current,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  current: string
}) {
  const [name, setName] = useState(current)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function save(event: React.FormEvent) {
    event.preventDefault()
    startTransition(async () => {
      const result = await renameTeam(name)
      if (!result.ok) {
        setError(result.error)
        return
      }
      onOpenChange(false)
      toast.success("Team renamed.")
      router.refresh()
    })
  }

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !pending && onOpenChange(next)}
      title="Rename team"
    >
      <form onSubmit={save} className="space-y-4 pt-1">
        <Field label="Team name" error={error ?? undefined}>
          {(props) => (
            <input
              {...props}
              autoFocus
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              className={inputClasses}
            />
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={secondaryButton}
          >
            Cancel
          </button>
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending && (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            )}
            <span>Save</span>
          </button>
        </div>
      </form>
    </Modal>
  )
}
