"use client"

import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ShieldCheck } from "lucide-react"

import { AnimatedTabs } from "@/components/account/animated-tabs"
import { CatalogPanel } from "@/components/admin/catalog-panel"
import { OverviewPanel } from "@/components/admin/overview-panel"
import { SubmissionsPanel } from "@/components/admin/submissions-panel"
import type { AdminData } from "@/lib/admin/queries"
import type { AdminTab } from "@/lib/admin/schemas"

/**
 * The owner-only console. Data comes from the server (already admin-checked);
 * every mutation is a Server Action that re-checks and revalidates /admin,
 * so the panels re-render with fresh data after each change.
 */
export function AdminConsole({
  data,
  initialTab,
  email,
}: {
  data: AdminData
  initialTab: AdminTab
  email: string | null
}) {
  const [tab, setTab] = useState<AdminTab>(initialTab)
  const reduceMotion = useReducedMotion()

  function changeTab(next: AdminTab) {
    setTab(next)
    // Keep the tab in the URL (shareable, survives refresh) without a server round trip.
    const url = new URL(window.location.href)
    if (next === "overview") url.searchParams.delete("tab")
    else url.searchParams.set("tab", next)
    window.history.replaceState(null, "", url)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-sky-600 dark:text-sky-400">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
            Owner only
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">Admin Console</h1>
        </div>
        {email && <p className="text-xs text-muted-foreground">Signed in as {email}</p>}
      </header>

      <AnimatedTabs
        className="mt-6"
        label="Admin sections"
        value={tab}
        onChange={changeTab}
        items={[
          { value: "overview", label: "Overview" },
          { value: "submissions", label: "Submissions", count: data.stats.submissions.pending },
          { value: "catalog", label: "Catalog", count: data.stats.apis.total },
        ]}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          role="tabpanel"
          aria-label={tab}
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="pt-6"
        >
          {tab === "overview" && (
            <OverviewPanel stats={data.stats} activity={data.activity} onReview={() => changeTab("submissions")} />
          )}
          {tab === "submissions" && <SubmissionsPanel submissions={data.submissions} />}
          {tab === "catalog" && <CatalogPanel apis={data.apis} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
