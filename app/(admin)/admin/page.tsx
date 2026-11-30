import type { Metadata } from "next"

import { AdminConsole } from "@/components/admin/admin-console"
import { getAdminUser, requireAdmin } from "@/lib/admin/auth"
import { getAdminData } from "@/lib/admin/queries"
import { ADMIN_TABS, type AdminTab } from "@/lib/admin/schemas"

/** Only the admin gets a real title; everyone else sees the plain 404. */
export async function generateMetadata(): Promise<Metadata> {
  if (!(await getAdminUser())) return {}
  return { title: "Admin Console", robots: { index: false, follow: false } }
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  // Checked again here (defense in depth; the layout already 404s).
  const admin = await requireAdmin()
  const [{ tab }, data] = await Promise.all([searchParams, getAdminData()])
  const initialTab: AdminTab = (ADMIN_TABS as readonly string[]).includes(tab ?? "")
    ? (tab as AdminTab)
    : "overview"

  return <AdminConsole data={data} initialTab={initialTab} email={admin.email} />
}
