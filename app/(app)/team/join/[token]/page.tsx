import type { Metadata } from "next"
import Link from "next/link"
import { AlertTriangle, Check, Users } from "lucide-react"

import { primaryButton, secondaryButton } from "@/components/account/form"
import { PageContainer } from "@/components/account/page-header"
import { JoinTeamButton } from "@/components/team/join-team-button"
import { requireUser } from "@/lib/auth/dal"
import { TEAM_SEATS } from "@/lib/pricing"
import { getInvitePreview } from "@/lib/team/queries"

export const metadata: Metadata = {
  title: "Join team",
  // Invite links are private.
  robots: { index: false, follow: false },
}

export default async function JoinTeamPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  await requireUser(`/team/join/${encodeURIComponent(token)}`)
  const invite = await getInvitePreview(token)

  return (
    <PageContainer className="max-w-lg">
      <div className="pt-16 sm:pt-24">
        <section className="rounded-2xl border bg-card p-6 text-center shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-8">
          {invite.status === "ok" ? (
            <>
              <Badge />
              <p className="mt-5 text-sm text-muted-foreground">
                {invite.ownerName} invited you to join
              </p>
              <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-balance">
                {invite.teamName}
              </h1>
              <ul className="mx-auto mt-6 max-w-xs space-y-2 text-left text-sm">
                {[
                  "The Team plan on your account, at no cost to you",
                  "Your teammates' shared project stacks",
                  "The team's favorite APIs",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-sky-500"
                    />
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-xs text-muted-foreground">
                {invite.seatsUsed} of {TEAM_SEATS} seats taken
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Link href="/explore" className={secondaryButton}>
                  Not now
                </Link>
                <JoinTeamButton token={token} teamName={invite.teamName} />
              </div>
            </>
          ) : invite.status === "member" ? (
            <Message
              title={`You're already on ${invite.teamName}`}
              body="Your seat is active."
              action={{ href: "/team", label: "Go to your team" }}
            />
          ) : invite.status === "other-team" ? (
            <Message
              warning
              title="You're already on a team"
              body={`You can only be on one team at a time. Leave ${invite.teamName} on your Team page first, then open this link again.`}
              action={{ href: "/team", label: "Go to your team" }}
            />
          ) : invite.status === "full" ? (
            <Message
              warning
              title={`${invite.teamName} is full`}
              body={`All ${TEAM_SEATS} seats are taken. Ask ${invite.ownerName} to free a seat, then open this link again.`}
              action={{ href: "/explore", label: "Back to API Finder" }}
            />
          ) : invite.status === "inactive" ? (
            <Message
              warning
              title="This team's plan isn't active"
              body={`${invite.ownerName} needs to renew the Team plan before anyone can join.`}
              action={{ href: "/explore", label: "Back to API Finder" }}
            />
          ) : (
            <Message
              warning
              title="This invite link doesn't work"
              body="It may have been reset, or the team was deleted. Ask your teammate for a new link."
              action={{ href: "/explore", label: "Back to API Finder" }}
            />
          )}
        </section>
      </div>
    </PageContainer>
  )
}

function Badge({ warning = false }: { warning?: boolean }) {
  return (
    <span
      className={
        warning
          ? "mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/25 dark:text-amber-300"
          : "mx-auto flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300"
      }
    >
      {warning ? (
        <AlertTriangle aria-hidden="true" className="size-5" />
      ) : (
        <Users aria-hidden="true" className="size-5" />
      )}
    </span>
  )
}

function Message({
  title,
  body,
  action,
  warning = false,
}: {
  title: string
  body: string
  action: { href: string; label: string }
  warning?: boolean
}) {
  return (
    <>
      <Badge warning={warning} />
      <h1 className="mt-5 font-display text-xl font-semibold tracking-tight text-balance">
        {title}
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-sm text-pretty text-muted-foreground">
        {body}
      </p>
      <Link href={action.href} className={`${primaryButton} mt-6`}>
        {action.label}
      </Link>
    </>
  )
}
