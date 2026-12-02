import { AppShell } from "@/components/app/app-shell"
import { VisitorShell } from "@/components/app/visitor-shell"
import { getCurrentUser } from "@/lib/auth/dal"

/**
 * The public, read-only catalog (/explore, /api/<slug>). Signed-in users get
 * the app shell with their theme; visitors and crawlers get the same app
 * navbar in its visitor variant (Log in / Sign up, plus a theme switch), so
 * the page behaves identically either way.
 */
export default async function CatalogLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const user = await getCurrentUser()
  if (user) return <AppShell user={user}>{children}</AppShell>
  return <VisitorShell>{children}</VisitorShell>
}
