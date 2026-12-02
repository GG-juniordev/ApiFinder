"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu } from "@base-ui/react/menu"
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react"
import {
  Bookmark,
  Compass,
  CreditCard,
  Crown,
  LayoutDashboard,
  LogIn,
  Menu as MenuIcon,
  Plus,
  Search,
  Send,
  Sparkles,
  Users,
} from "lucide-react"

import Icon from "@/components/ui/Icon"
import { useAppChrome } from "@/components/app/app-chrome"
import { prefetchSearchIndex } from "@/components/app/command-palette"
import { NotificationsMenu } from "@/components/app/notifications-menu"
import { ProfileMenu } from "@/components/app/profile-menu"
import { SavedMenu } from "@/components/app/saved-menu"
import { ThemeMenu, ThemeSubmenu } from "@/components/app/theme-switcher"
import { useModifierKey } from "@/hooks/use-modifier-key"
import type { CurrentUser } from "@/lib/auth/dal"
import { marketingFonts } from "@/lib/marketing/fonts"
import type { PlanId } from "@/lib/pricing"
import { cn } from "@/lib/utils"

/** Pixels of scroll before the navbar is allowed to hide. */
const HIDE_AFTER = 80
/** Ignore tiny scroll jitters (trackpads) below this delta. */
const SCROLL_DELTA = 6

type NavItem = {
  href: string
  label: string
  icon: typeof Compass
  /** Path prefixes that count as this section (API detail pages = Explore). */
  match: string[]
}

const PRIMARY: NavItem[] = [
  {
    href: "/explore",
    label: "Explore",
    icon: Compass,
    match: ["/explore", "/api/"],
  },
  { href: "/ai", label: "AI Architect", icon: Sparkles, match: ["/ai"] },
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: ["/dashboard"],
  },
]

/** Team plan (owners and members): the team's shared stacks and favorites. */
const TEAM_ITEM: NavItem = {
  href: "/team",
  label: "Team",
  icon: Users,
  match: ["/team"],
}

/** Extra destinations in the mobile menu (desktop has them elsewhere). */
const MOBILE_EXTRA: NavItem[] = [
  { href: "/saved", label: "Saved APIs", icon: Bookmark, match: ["/saved"] },
  { href: "/submit", label: "Submit an API", icon: Send, match: ["/submit"] },
]

/** Signed-out visitors on the public catalog: no dashboard, pricing instead. */
const VISITOR_PRIMARY: NavItem[] = [
  PRIMARY[0],
  PRIMARY[1],
  { href: "/pricing", label: "Pricing", icon: CreditCard, match: ["/pricing"] },
]
const VISITOR_MOBILE_EXTRA: NavItem[] = [MOBILE_EXTRA[1]]

function isActive(item: NavItem, pathname: string) {
  return item.match.some((prefix) =>
    prefix.endsWith("/")
      ? pathname.startsWith(prefix)
      : pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

/**
 * The app's top navbar: fixed, slides away on scroll down and back on
 * scroll up, ⌘K search. `user: null` is the visitor variant used on the
 * public catalog (/explore, /api/<slug>): same bar and behavior, with
 * Log in / Sign up instead of the account controls.
 */
export function AppNavbar({
  user,
  apiCount,
  plan = "explorer",
  isAdmin = false,
  unreadNotifications = 0,
}: {
  user: CurrentUser | null
  apiCount: number
  plan?: PlanId
  /** Shows the Admin link in the profile menu (computed server-side). */
  isAdmin?: boolean
  /** Unread submission reviews, for the bell badge (computed server-side). */
  unreadNotifications?: number
}) {
  const { navHidden, setNavHidden, searchOpen, openSearch } = useAppChrome()
  const [scrolled, setScrolled] = useState(false)
  const { scrollY } = useScroll()
  const reduceMotion = useReducedMotion()
  const pathname = usePathname()
  const mod = useModifierKey()
  const visitor = user === null
  const free = !visitor && plan === "explorer"
  const team = !visitor && plan === "team"
  const primary = visitor
    ? VISITOR_PRIMARY
    : team
      ? [...PRIMARY, TEAM_ITEM]
      : PRIMARY

  useMotionValueEvent(scrollY, "change", (latest) => {
    const delta = latest - (scrollY.getPrevious() ?? 0)
    setScrolled(latest > 4)
    if (searchOpen) return
    if (latest < HIDE_AFTER) setNavHidden(false)
    else if (delta > SCROLL_DELTA) setNavHidden(true)
    else if (delta < -SCROLL_DELTA) setNavHidden(false)
  })

  return (
    <motion.header
      initial={false}
      animate={{ y: navHidden ? "-100%" : "0%" }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 500, damping: 42, mass: 0.7 }
      }
      // Keyboard users must never tab into a hidden bar.
      onFocusCapture={() => setNavHidden(false)}
      className={cn(
        "fixed inset-x-0 top-0 z-50 h-16 border-b transition-[background-color,border-color] duration-200 md:backdrop-blur-md",
        // Near-opaque on phones (no blur: cheaper scrolling on mobile GPUs).
        scrolled
          ? "border-border bg-background/95 md:bg-background/85"
          : "border-border/60 bg-background/95 md:bg-background/75"
      )}
    >
      <nav
        aria-label="App"
        className="mx-auto flex h-full max-w-[96rem] items-center gap-2 px-4 sm:px-6"
      >
        <MobileNavMenu
          pathname={pathname}
          free={free}
          visitor={visitor}
          team={team}
        />

        {/* Brand */}
        <Link
          href={visitor ? "/" : "/explore"}
          aria-label="API Finder home"
          className="flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <Icon eager className="size-8" />
          <span className="hidden text-[15px] font-semibold tracking-tight sm:inline">
            API Finder
          </span>
        </Link>

        {/* Primary sections */}
        <ul className="ml-4 hidden items-center gap-0.5 md:flex">
          {primary.map((item) => {
            const active = isActive(item, pathname)
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-8 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="app-nav-active"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 500, damping: 40 }
                      }
                      className="absolute inset-0 rounded-md bg-muted"
                    />
                  )}
                  <span className="relative">{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>

        {/* Actions */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Search: compact field on desktop, icon on mobile (opens ⌘K) */}
          <button
            type="button"
            onClick={openSearch}
            onPointerEnter={prefetchSearchIndex}
            onFocus={prefetchSearchIndex}
            aria-label={`Search ${apiCount} APIs`}
            aria-keyshortcuts="Meta+K Control+K"
            className="flex size-10 items-center justify-center rounded-lg text-muted-foreground md:size-9 transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 lg:h-9 lg:w-52 lg:justify-start xl:w-64 lg:gap-2 lg:border lg:border-border lg:px-3 lg:hover:border-foreground/15 lg:hover:bg-muted/50"
          >
            <Search aria-hidden="true" className="size-4 shrink-0" />
            <span className="hidden text-sm lg:inline">Search APIs</span>
            <kbd className="ml-auto hidden items-center gap-0.5 rounded border border-border px-1.5 text-[11px] text-muted-foreground lg:inline-flex">
              {mod}
              <span>K</span>
            </kbd>
          </button>

          {visitor && (
            <>
              {/* Signed-in users have this in the profile menu; below md
                  visitors find it in the navigation menu. */}
              <ThemeMenu className="hidden md:flex" />
              <Link
                href={`/login?next=${encodeURIComponent(pathname)}`}
                className="hidden h-9 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 sm:flex"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="flex h-9 items-center rounded-lg bg-sky-500 px-3 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-[background-color,translate] outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:translate-y-px"
              >
                Sign up
              </Link>
            </>
          )}

          {free && (
            <Link
              href="/pricing"
              title="Upgrade to Pro"
              // Keep "Upgrade" as-is under browser page translation (Chrome,
              // Edge…): `translate="no"` is the standard, `notranslate` is
              // what Google Translate also checks.
              translate="no"
              // Premium pill: one-color sky border with a soft sky tint,
              // crown + gradient label + PRO tag, and a light sweep on
              // hover. Crown only from lg to xl (the navbar has no room for
              // the label between 1024 and 1280px); labelled from xl.
              // Phones and tablets get it in the navigation menu.
              className="notranslate group/upgrade relative isolate hidden h-9 shrink-0 items-center overflow-hidden rounded-lg border border-sky-500/45 bg-background transition-[border-color,box-shadow,translate] outline-none hover:border-sky-500/80 hover:shadow-[0_4px_18px_-4px_rgb(14_165_233/0.5)] focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:translate-y-px lg:flex"
            >
              {/* Decorative layers, under the content (-z-10 inside `isolate`). */}
              <span
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-sky-500/10"
              />
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 -z-10 w-10 -translate-x-full -skew-x-12 bg-linear-to-r from-transparent via-white/40 to-transparent duration-0 motion-safe:transition-[translate] motion-safe:ease-in-out motion-safe:group-hover/upgrade:translate-x-[10rem] motion-safe:group-hover/upgrade:duration-700 dark:via-white/25"
              />
              {/* Content. */}
              <span className="flex items-center gap-1.5 px-2.5 xl:pr-1.5 xl:pl-3">
                <Crown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-amber-500 drop-shadow-[0_1px_2px_rgb(245_158_11/0.35)] dark:text-amber-400"
                />
                <span className="sr-only bg-linear-to-r from-sky-600 to-indigo-600 bg-clip-text text-sm font-semibold whitespace-nowrap text-transparent xl:not-sr-only dark:from-sky-300 dark:to-indigo-300">
                  Upgrade
                </span>
                <span
                  aria-hidden="true"
                  className="hidden h-5 items-center rounded-[5px] bg-linear-to-r from-sky-500 to-indigo-500 px-1.5 font-display text-[10px] font-semibold tracking-wider text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] xl:inline-flex"
                >
                  PRO
                </span>
              </span>
            </Link>
          )}

          {!visitor && (
            <>
              {/* Submission reviews: always visible, so the badge is too. */}
              <NotificationsMenu initialUnread={unreadNotifications} />

              {/* Quick access to favorites (also in the profile menu); hidden at md,
                  where the desktop links leave no room for it. */}
              <SavedMenu className="hidden sm:flex md:hidden lg:flex" />

              <Link
                href="/ai"
                className="flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg bg-foreground md:h-9 md:min-w-0 px-3 text-sm font-medium text-background transition-[opacity,translate] outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:translate-y-px"
              >
                <Plus aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">New project</span>
                <span className="sr-only sm:hidden">New project</span>
              </Link>

              <span
                aria-hidden="true"
                className="mx-1 hidden h-5 w-px bg-border sm:block"
              />

              <ProfileMenu user={user} isAdmin={isAdmin} />
            </>
          )}
        </div>
      </nav>
    </motion.header>
  )
}

const menuItem =
  "flex h-10 cursor-pointer items-center gap-3 rounded-md px-2.5 text-sm text-foreground outline-none select-none data-highlighted:bg-muted [&_svg]:size-4 [&_svg]:text-muted-foreground"

/** Below md: every section in one menu. */
function MobileNavMenu({
  pathname,
  free,
  visitor,
  team,
}: {
  pathname: string
  free: boolean
  visitor: boolean
  team: boolean
}) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Open navigation menu"
        className="-ml-1.5 flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 data-popup-open:bg-muted data-popup-open:text-foreground md:hidden"
      >
        <MenuIcon aria-hidden="true" className="size-5" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="start"
          sideOffset={12}
          className="z-60"
        >
          <Menu.Popup
            className={cn(
              marketingFonts,
              "w-64 origin-(--transform-origin) rounded-xl border bg-popover p-1.5 font-text text-popover-foreground shadow-[0_20px_50px_-12px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            {(visitor
              ? [...VISITOR_PRIMARY, ...VISITOR_MOBILE_EXTRA]
              : [...PRIMARY, ...(team ? [TEAM_ITEM] : []), ...MOBILE_EXTRA]
            ).map((item) => {
              const active = isActive(item, pathname)
              return (
                <Menu.LinkItem
                  key={item.href}
                  render={
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                    />
                  }
                  className={cn(
                    menuItem,
                    active && "bg-muted font-medium [&_svg]:text-sky-500"
                  )}
                >
                  <item.icon aria-hidden="true" />
                  {item.label}
                </Menu.LinkItem>
              )
            })}
            {visitor && (
              <>
                <Menu.Separator className="my-1 h-px bg-border" />
                <Menu.LinkItem
                  render={
                    <Link
                      href={`/login?next=${encodeURIComponent(pathname)}`}
                    />
                  }
                  className={menuItem}
                >
                  <LogIn aria-hidden="true" />
                  Log in
                </Menu.LinkItem>
                <Menu.Separator className="my-1 h-px bg-border" />
                <ThemeSubmenu itemClassName={menuItem} />
              </>
            )}
            {free && (
              <>
                <Menu.Separator className="my-1 h-px bg-border" />
                <Menu.LinkItem
                  render={<Link href="/pricing" />}
                  // Not translated by browser page translation (see navbar).
                  translate="no"
                  className={cn(
                    menuItem,
                    "notranslate font-semibold text-sky-600 dark:text-sky-400 [&_svg]:text-amber-500"
                  )}
                >
                  <Crown aria-hidden="true" />
                  Upgrade to Pro
                </Menu.LinkItem>
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
