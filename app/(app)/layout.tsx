import { AppShell } from "@/components/app/app-shell"
import { requireUser } from "@/lib/auth/dal"

/**
 * Authenticated app shell. The proxy already redirects signed-out users;
 * `requireUser` is the authoritative check (and gives us the profile data).
 */
export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const user = await requireUser()
  return <AppShell user={user}>{children}</AppShell>
}
