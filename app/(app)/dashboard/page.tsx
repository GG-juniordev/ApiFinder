import type { Metadata } from "next"

import { DashboardView } from "@/components/dashboard/dashboard-view"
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
import { getUsage, getUserPlan } from "@/lib/ai/plan"
import { requireUser } from "@/lib/auth/dal"

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your API Finder account: AI projects, usage, favorites and defaults.",
}

const PROJECT_LIST_LIMIT = 20

export default async function DashboardPage() {
  const user = await requireUser("/dashboard")
  const [profile, plan, projects, favorites, savedCount, submissions, activity, feed] =
    await Promise.all([
      getProfile(),
      getUserPlan(),
      getRecentChats(PROJECT_LIST_LIMIT),
      // Even, so the two-column favorites grid has no gap.
      getSavedApis(6),
      getSavedCount(),
      getSubmissions(),
      getAiActivity(14),
      getActivityFeed(8),
    ])
  const usage = await getUsage(plan)
  // eslint-disable-next-line react-hooks/purity -- server component, rendered per request
  const now = Date.now()

  return (
    <DashboardView
      viewer={withProfile(user, profile)}
      profile={profile}
      plan={plan}
      usage={usage}
      projects={projects}
      favorites={favorites}
      savedCount={savedCount}
      submissions={submissions}
      activity={activity}
      feed={feed}
      now={now}
    />
  )
}
