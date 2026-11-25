import type { Metadata } from "next"

import { PageContainer, PageHeader } from "@/components/account/page-header"
import { SubmitWorkspace } from "@/components/account/submit-workspace"
import { getSubmissions } from "@/lib/account/queries"
import { requireUser } from "@/lib/auth/dal"

export const metadata: Metadata = {
  title: "Submit an API",
  description: "Suggest an API for the API Finder catalog and track its review.",
}

export default async function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  await requireUser("/submit")
  const [{ tab }, submissions] = await Promise.all([searchParams, getSubmissions()])

  return (
    <PageContainer>
      <PageHeader
        title="Submit an API"
        description="Know an API developers should find? Share it with the community. Every submission is reviewed before it's listed."
      />
      <SubmitWorkspace
        initialSubmissions={submissions}
        initialTab={tab === "mine" ? "mine" : "submit"}
      />
    </PageContainer>
  )
}
