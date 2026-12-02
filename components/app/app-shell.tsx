import type { ReactNode } from "react"

import { AppChromeProvider } from "@/components/app/app-chrome"
import { AppFrame } from "@/components/app/app-frame"
import { AppNavbar } from "@/components/app/app-navbar"
import { CommandPalette } from "@/components/app/command-palette"
import { AppToaster } from "@/components/app/app-toaster"
import { CookieBanner } from "@/components/legal/cookie-banner"
import { getUnreadNotificationCount } from "@/lib/account/notifications"
import { getProfile, withProfile } from "@/lib/account/queries"
import { isAdminEmail } from "@/lib/admin/auth"
import { getUserPlan } from "@/lib/ai/plan"
import { getApiCount } from "@/lib/apis/queries"
import type { CurrentUser } from "@/lib/auth/dal"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * Signed-in chrome: smart auto-hiding navbar + ⌘K palette. Used by the (app)
 * route group and by shared pages (e.g. /pricing) for signed-in visitors.
 */
export async function AppShell({
  user,
  children,
}: {
  user: CurrentUser
  children: ReactNode
}) {
  const [apiCount, profile, plan, unreadNotifications] = await Promise.all([
    getApiCount(),
    getProfile(),
    getUserPlan(), // cached: shared with pages that read the plan too
    getUnreadNotificationCount(),
  ])
  // Name and avatar from the editable profile (Settings) win over auth metadata.
  const viewer = withProfile(user, profile)

  return (
    <AppChromeProvider>
      <div
        className={cn(
          marketingFonts,
          "min-h-svh bg-background font-text text-foreground antialiased selection:bg-sky-500/25"
        )}
      >
        <AppFrame
          navbar={
            <AppNavbar
              user={viewer}
              apiCount={apiCount}
              plan={plan}
              isAdmin={isAdminEmail(user.email)}
              unreadNotifications={unreadNotifications}
            />
          }
        >
          {children}
        </AppFrame>
        <CommandPalette />
        <AppToaster />
        <CookieBanner />
      </div>
    </AppChromeProvider>
  )
}
