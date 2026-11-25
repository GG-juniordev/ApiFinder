import type { Metadata } from "next"
import Link from "next/link"
import { Compass } from "lucide-react"

import { PageContainer, PageHeader } from "@/components/account/page-header"
import { SavedLibrary } from "@/components/account/saved-library"
import { getSavedApis } from "@/lib/account/queries"
import { requireUser } from "@/lib/auth/dal"

export const metadata: Metadata = {
  title: "Saved APIs",
  description: "Your personal library of bookmarked APIs.",
}

export default async function SavedPage() {
  await requireUser("/saved")
  const saved = await getSavedApis()

  return (
    <PageContainer className="max-w-[96rem]">
      <PageHeader
        title="Saved APIs"
        description="Your personal API library. Ask the AI how to integrate any of them into your stack."
        actions={
          <Link
            href="/explore"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Compass aria-hidden="true" className="size-4" />
            Explore catalog
          </Link>
        }
      />
      <SavedLibrary initial={saved} />
    </PageContainer>
  )
}
