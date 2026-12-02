"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Check, Heart, Layers, Link2, Loader2, Users } from "lucide-react"

import {
  Field,
  inputClasses,
  primaryButton,
  secondaryButton,
} from "@/components/account/form"
import { checkoutPath } from "@/lib/billing/plans"
import { TEAM_SEATS } from "@/lib/pricing"
import { createTeam } from "@/lib/team/actions"

const PERKS = [
  {
    icon: Users,
    title: `Up to ${TEAM_SEATS} developer seats`,
    body: "Everyone you invite gets the full Team plan: unlimited projects and the stronger AI model.",
  },
  {
    icon: Layers,
    title: "Shared project stacks",
    body: "Share a project's API stack so teammates see the same picks, costs and install commands.",
  },
  {
    icon: Heart,
    title: "Team API favorites",
    body: "Keep one list of the APIs your team relies on, editable by everyone.",
  },
]

/**
 * /team without a seat. Team subscribers create their team here; everyone
 * else sees what the Team plan adds, and how invite links work.
 */
export function TeamStart({
  canCreate,
  defaultName,
  justUpgraded = false,
}: {
  /** Pays for the Team plan themselves. */
  canCreate: boolean
  defaultName: string
  /** Arrived right after switching to the Team plan. */
  justUpgraded?: boolean
}) {
  const [name, setName] = useState(defaultName)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function create(event: React.FormEvent) {
    event.preventDefault()
    startTransition(async () => {
      const result = await createTeam(name)
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success("Team created. Copy the invite link to add teammates.")
      router.refresh()
    })
  }

  return (
    <>
      {justUpgraded && (
        <p
          role="status"
          className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
        >
          <Check aria-hidden="true" className="size-4 shrink-0" />
          <span>
            <span className="font-semibold">You&apos;re on the Team plan.</span>{" "}
            Create your team below to start inviting developers.
          </span>
        </p>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <section className="rounded-2xl border bg-card p-6 sm:p-8">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
            <Users aria-hidden="true" className="size-5" />
          </span>
          <h2 className="mt-5 font-display text-xl font-semibold tracking-tight">
            {canCreate ? "Create your team" : "Build together on the Team plan"}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-pretty text-muted-foreground">
            {canCreate
              ? "Name your team, then share the invite link. Your teammates join with their own API Finder accounts."
              : `Invite up to ${TEAM_SEATS} developers, share project stacks and keep one list of team favorite APIs.`}
          </p>

          {canCreate ? (
            <form
              onSubmit={create}
              className="mt-6 flex max-w-md flex-col gap-3 sm:flex-row sm:items-start"
            >
              <div className="min-w-0 flex-1">
                <Field label="Team name" error={error ?? undefined}>
                  {(props) => (
                    <input
                      {...props}
                      value={name}
                      maxLength={60}
                      onChange={(e) => {
                        setName(e.target.value)
                        setError(null)
                      }}
                      className={inputClasses}
                    />
                  )}
                </Field>
              </div>
              <button
                type="submit"
                disabled={pending || !name.trim()}
                className={`${primaryButton} sm:mt-7`}
              >
                {pending && (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                )}
                <span>Create team</span>
              </button>
            </form>
          ) : (
            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                href={checkoutPath("team", "monthly")}
                className={primaryButton}
              >
                Upgrade to Team
              </Link>
              <Link href="/pricing" className={secondaryButton}>
                Compare plans
              </Link>
            </div>
          )}

          {!canCreate && (
            <p className="mt-6 flex items-start gap-2 rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
              <Link2
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-sky-500"
              />
              <span>
                <span className="font-medium text-foreground">
                  Got an invite?
                </span>{" "}
                Open the link a teammate sent you to join their team. Seats are
                included in their plan.
              </span>
            </p>
          )}
        </section>

        <ul className="flex flex-col gap-3">
          {PERKS.map(({ icon: PerkIcon, title, body }) => (
            <li
              key={title}
              className="flex gap-3 rounded-2xl border bg-card p-4"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-sky-600 dark:text-sky-300">
                <PerkIcon aria-hidden="true" className="size-4" />
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  {title}
                  {canCreate && (
                    <Check
                      aria-hidden="true"
                      className="size-3.5 text-emerald-500"
                    />
                  )}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
