"use client"

import { useTransition } from "react"
import Link from "next/link"
import { Menu } from "@base-ui/react/menu"
import {
  Bookmark,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Palette,
  Send,
  Settings,
  ShieldCheck,
} from "lucide-react"

import { ThemeSegmented } from "@/components/app/theme-switcher"
import { logout } from "@/lib/auth/actions"
import type { CurrentUser } from "@/lib/auth/dal"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

const itemClasses =
  "flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm text-foreground outline-none select-none data-highlighted:bg-muted data-highlighted:text-foreground [&_svg]:size-4 [&_svg]:text-muted-foreground data-highlighted:[&_svg]:text-sky-500"

const links = [
  { href: "/dashboard", label: "Personal Dashboard", icon: LayoutDashboard },
  { href: "/saved", label: "Saved APIs", icon: Bookmark },
  { href: "/submit", label: "Submit an API", icon: Send },
  { href: "/settings", label: "Settings", icon: Settings },
] as const

export function Avatar({
  user,
  className,
}: {
  user: CurrentUser
  className?: string
}) {
  const initial = (user.name ?? user.email ?? "?").slice(0, 1).toUpperCase()
  return user.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- OAuth avatar from an arbitrary provider host
    <img
      src={user.avatarUrl}
      alt=""
      referrerPolicy="no-referrer"
      className={cn("rounded-full object-cover", className)}
    />
  ) : (
    <span
      className={cn(
        "flex items-center justify-center rounded-full bg-linear-to-br from-sky-400 to-blue-600 font-display font-semibold text-white",
        className
      )}
    >
      {initial}
    </span>
  )
}

export function ProfileMenu({
  user,
  isAdmin = false,
}: {
  user: CurrentUser
  /** Owner only (decided on the server from ADMIN_EMAIL): shows the Admin link. */
  isAdmin?: boolean
}) {
  const [loggingOut, startLogout] = useTransition()

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Open profile menu"
        className="rounded-full ring-offset-2 ring-offset-background transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-sky-500 data-popup-open:ring-2 data-popup-open:ring-sky-500/60"
      >
        <Avatar user={user} className="size-9 text-sm" />
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={10}
          className="z-60"
        >
          <Menu.Popup
            className={cn(
              marketingFonts,
              "w-64 origin-(--transform-origin) rounded-xl border bg-popover p-1.5 font-text text-popover-foreground shadow-[0_20px_50px_-12px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            {/* User info */}
            <div className="flex items-center gap-3 px-2.5 py-2.5">
              <Avatar user={user} className="size-9 text-sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {user.name ?? "Your account"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>

            <Menu.Separator className="my-1 h-px bg-border" />

            <Menu.Group>
              {links.map(({ href, label, icon: ItemIcon }) => (
                <Menu.LinkItem
                  key={href}
                  render={<Link href={href} />}
                  className={itemClasses}
                >
                  <ItemIcon aria-hidden="true" />
                  {label}
                </Menu.LinkItem>
              ))}
              {isAdmin && (
                <Menu.LinkItem
                  render={<Link href="/admin" />}
                  className={cn(itemClasses, "[&_svg]:text-sky-500")}
                >
                  <ShieldCheck aria-hidden="true" />
                  Admin
                </Menu.LinkItem>
              )}
            </Menu.Group>

            <Menu.Separator className="my-1 h-px bg-border" />

            {/* Theme, one click away (also in the navbar and Settings). */}
            <div className="flex h-10 items-center justify-between gap-3 px-2.5">
              <span className="flex items-center gap-2.5 text-sm">
                <Palette aria-hidden="true" className="size-4 text-muted-foreground" />
                Theme
              </span>
              <ThemeSegmented />
            </div>

            <Menu.Separator className="my-1 h-px bg-border" />

            <Menu.Item
              closeOnClick={false}
              disabled={loggingOut}
              onClick={() => startLogout(() => logout())}
              className={cn(itemClasses, "data-disabled:opacity-60")}
            >
              {loggingOut ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <LogOut aria-hidden="true" />
              )}
              {loggingOut ? "Logging out…" : "Log out"}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
