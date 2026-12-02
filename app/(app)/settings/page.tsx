import type { Metadata } from "next"

import { PageContainer, PageHeader } from "@/components/account/page-header"
import {
  SettingsWorkspace,
  type SettingsTab,
} from "@/components/account/settings-workspace"
import { getProfile } from "@/lib/account/queries"
import { MODEL_BY_PLAN } from "@/lib/ai/models"
import { getOwnPlan, getUsage, getUserPlan } from "@/lib/ai/plan"
import { requireUser } from "@/lib/auth/dal"
import { getBilling } from "@/lib/billing/queries"
import { getMembership } from "@/lib/team/queries"

export const metadata: Metadata = {
  title: "Settings",
  description: "Profile, developer defaults, plan and account settings.",
}

const TABS: SettingsTab[] = ["profile", "defaults", "billing", "account"]

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; password?: string; billing?: string }>
}) {
  const user = await requireUser("/settings")
  const [
    { tab, password, billing: billingFlag },
    profile,
    plan,
    ownPlan,
    billing,
    membership,
  ] = await Promise.all([
    searchParams,
    getProfile(),
    getUserPlan(),
    getOwnPlan(),
    getBilling(),
    getMembership(),
  ])
  const usage = await getUsage(plan)
  // A Team plan that comes from a seat on someone else's team.
  const viaSeat = plan === "team" && ownPlan !== "team"

  return (
    <PageContainer className="max-w-5xl">
      <PageHeader
        title="Settings"
        description="Manage your profile, defaults, plan and account."
      />
      <SettingsWorkspace
        email={user.email}
        authName={user.name}
        authAvatarUrl={user.avatarUrl}
        profile={profile}
        plan={plan}
        modelLabel={MODEL_BY_PLAN[plan].label}
        usage={usage}
        billing={billing}
        portalError={billingFlag === "portal_error"}
        team={
          membership || viaSeat
            ? { name: membership?.teamName ?? null, viaSeat }
            : null
        }
        deletion={{
          ownedTeam: membership?.role === "owner" ? membership.teamName : null,
          activeSubscription:
            billing.hasSubscription &&
            billing.status !== "canceled" &&
            billing.status !== "incomplete_expired",
        }}
        initialTab={
          TABS.includes(tab as SettingsTab) ? (tab as SettingsTab) : "profile"
        }
        passwordUpdated={password === "updated"}
        planChanged={billingFlag === "changed"}
      />
    </PageContainer>
  )
}
