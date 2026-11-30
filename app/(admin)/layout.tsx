import { AppShell } from "@/components/app/app-shell"
import { requireAdmin } from "@/lib/admin/auth"

/**
 * Owner-only area. Its own route group (not (app)), because the (app)
 * layout redirects signed-out visitors to /login, which would reveal that
 * /admin exists. Here everyone who isn't the admin, signed in or not, gets
 * a plain 404 before anything renders or streams.
 */
export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const admin = await requireAdmin()
  return <AppShell user={admin}>{children}</AppShell>
}
