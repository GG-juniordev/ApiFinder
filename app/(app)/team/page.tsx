import type { Metadata } from "next"

import { PageContainer, PageHeader } from "@/components/account/page-header"
import { TeamStart } from "@/components/team/team-start"
import { TeamWorkspace } from "@/components/team/team-workspace"
import { getProfile, getRecentChats, withProfile } from "@/lib/account/queries"
import { getOwnPlan } from "@/lib/ai/plan"
import { requireUser } from "@/lib/auth/dal"
import { TEAM_SEATS } from "@/lib/pricing"
import {
  getSharedProjects,
  getTeam,
  getTeamFavorites,
} from "@/lib/team/queries"
import type { ShareableProject } from "@/lib/team/types"

export const metadata: Metadata = {
  title: "Team",
  description: "Team seats, shared project stacks and team API favorites.",
}

export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{ upgraded?: string }>
}) {
  const [authUser, { upgraded }] = await Promise.all([
    requireUser("/team"),
    searchParams,
  ])
  const [team, ownPlan, profile] = await Promise.all([
    getTeam(),
    getOwnPlan(),
    getProfile(),
  ])

  if (!team) {
    const user = withProfile(authUser, profile)
    const first = (user.name ?? user.email?.split("@")[0] ?? "").split(" ")[0]
    return (
      <PageContainer className="max-w-6xl">
        <PageHeader
          title="Team"
          description={`Share project stacks and API favorites with up to ${TEAM_SEATS} developers.`}
        />
        <TeamStart
          canCreate={ownPlan === "team"}
          justUpgraded={upgraded === "1" && ownPlan === "team"}
          defaultName={first ? `${first}'s team` : "My team"}
        />
      </PageContainer>
    )
  }

  const [projects, favorites, chats] = await Promise.all([
    getSharedProjects(),
    getTeamFavorites(),
    getRecentChats(100),
  ])
  // Your projects with APIs in their stack that aren't shared yet.
  const shared = new Set(projects.map((p) => p.sessionId))
  const shareable: ShareableProject[] = chats
    .filter((chat) => chat.stackCount > 0 && !shared.has(chat.id))
    .map(({ id, title, language, stackCount, updatedAt }) => ({
      id,
      title,
      language,
      stackCount,
      updatedAt,
    }))

  return (
    <PageContainer className="max-w-[96rem]">
      <TeamWorkspace
        team={team}
        projects={projects}
        favorites={favorites}
        shareable={shareable}
      />
    </PageContainer>
  )
}
