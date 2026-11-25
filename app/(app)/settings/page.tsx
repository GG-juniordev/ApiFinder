import type { Metadata } from "next"

import { PageContainer, PageHeader } from "@/components/account/page-header"
import { SettingsWorkspace, type SettingsTab } from "@/components/account/settings-workspace"
import { getProfile } from "@/lib/account/queries"
import { MODEL_BY_PLAN } from "@/lib/ai/models"
import { getUsage, getUserPlan } from "@/lib/ai/plan"
import { requireUser } from "@/lib/auth/dal"

export const metadata: Metadata = {
  title: "Settings",
  description: "Profile, developer defaults, plan and account settings.",
}

const TABS: SettingsTab[] = ["profile", "defaults", "billing", "account"]

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; password?: string }>
}) {
  const user = await requireUser("/settings")
  const [{ tab, password }, profile, plan] = await Promise.all([
    searchParams,
    getProfile(),
    getUserPlan(),
  ])
  const usage = await getUsage(plan)

  return (
    <PageContainer className="max-w-5xl">
      <PageHeader title="Settings" description="Manage your profile, defaults, plan and account." />
      <SettingsWorkspace
        email={user.email}
        authName={user.name}
        authAvatarUrl={user.avatarUrl}
        profile={profile}
        plan={plan}
        modelLabel={MODEL_BY_PLAN[plan].label}
        usage={usage}
        initialTab={TABS.includes(tab as SettingsTab) ? (tab as SettingsTab) : "profile"}
        passwordUpdated={password === "updated"}
      />
    </PageContainer>
  )
}
