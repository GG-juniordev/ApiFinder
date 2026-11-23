import type { Metadata } from "next"
import Link from "next/link"
import { CheckCircle2, KeyRound, LogOut } from "lucide-react"

import Icon from "@/components/ui/Icon"
import { logout } from "@/lib/auth/actions"
import { requireUser } from "@/lib/auth/dal"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Your account — API Finder",
}

/**
 * Minimal protected page: proves the session works end to end and gives
 * users a place to change their password and sign out. Replace or extend it
 * with the real dashboard later.
 */
export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ password?: string }>
}) {
  const user = await requireUser("/account")
  const { password } = await searchParams
  const initials = (user.name ?? user.email ?? "?").slice(0, 1).toUpperCase()

  return (
    <div
      className={cn(
        marketingFonts,
        "flex min-h-svh flex-col bg-background font-text text-foreground"
      )}
    >
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Icon eager className="size-8" />
            <span className="font-display text-[15px] font-semibold tracking-tight">
              API Finder
            </span>
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="flex h-9 items-center gap-2 rounded-md px-3 text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <LogOut aria-hidden="true" className="size-4" />
              Log out
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-6 py-12">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Your account
        </h1>

        {password === "updated" && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 aria-hidden="true" className="size-4" />
            Your password was updated.
          </p>
        )}

        <section className="flex items-center gap-4 rounded-xl border bg-card p-6">
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote OAuth avatar, domain not configured for next/image
            <img
              src={user.avatarUrl}
              alt=""
              className="size-14 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-14 items-center justify-center rounded-full bg-sky-500/15 font-display text-xl font-semibold text-sky-600 dark:text-sky-300">
              {initials}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium">{user.name ?? "No name set"}</p>
            <p className="truncate text-sm text-muted-foreground">
              {user.email}
            </p>
          </div>
        </section>

        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-display text-lg font-semibold">Security</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Change the password you use to log in with email.
          </p>
          <Link
            href="/reset-password"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <KeyRound aria-hidden="true" className="size-4" />
            Change password
          </Link>
        </section>
      </main>
    </div>
  )
}
