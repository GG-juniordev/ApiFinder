import { AppShell } from "@/components/app/app-shell"
import { Footer } from "@/components/marketing/footer"
import { MarketingShell } from "@/components/marketing/marketing-shell"
import { getCurrentUser } from "@/lib/auth/dal"

/**
 * /pricing is shared: signed-in users keep the app chrome (navbar, ⌘K,
 * their theme), visitors get the marketing chrome. Same page in both, with
 * the site footer either way (MarketingShell renders its own).
 */
export default async function PricingLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const user = await getCurrentUser()
  if (user) {
    return (
      <AppShell user={user}>
        {children}
        <Footer />
      </AppShell>
    )
  }
  return <MarketingShell>{children}</MarketingShell>
}
