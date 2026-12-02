"use client"

import { useSyncExternalStore } from "react"
import { Menu } from "@base-ui/react/menu"
import { Check, ChevronDown, ChevronRight, Monitor, Moon, Palette, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

export const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const

type ThemeValue = (typeof THEME_OPTIONS)[number]["value"]

const noSubscribe = () => () => {}

/**
 * next-themes only knows the stored choice after mount, so nothing is
 * selected during SSR and hydration.
 */
function useThemeChoice() {
  const { theme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false)
  const current = mounted ? ((theme ?? "system") as ThemeValue) : null
  return {
    current,
    option: THEME_OPTIONS.find((o) => o.value === current) ?? null,
    setTheme: (value: ThemeValue) => setTheme(value),
  }
}

const popupClasses = cn(
  marketingFonts,
  "w-40 origin-(--transform-origin) rounded-xl border bg-popover p-1.5 font-text text-popover-foreground shadow-[0_20px_50px_-12px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
)

const optionClasses =
  "flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm text-foreground outline-none select-none data-highlighted:bg-muted [&_svg]:size-4 [&_svg]:text-muted-foreground data-checked:[&_svg]:text-sky-500"

/** The three choices as menu radio items (shared by both variants). */
function ThemeOptions() {
  const { current, setTheme } = useThemeChoice()
  return (
    <Menu.RadioGroup value={current} onValueChange={(value: ThemeValue) => setTheme(value)}>
      {THEME_OPTIONS.map(({ value, label, icon: OptionIcon }) => (
        <Menu.RadioItem key={value} value={value} closeOnClick className={optionClasses}>
          <OptionIcon aria-hidden="true" />
          {label}
          <Menu.RadioItemIndicator className="ml-auto flex">
            <Check aria-hidden="true" />
          </Menu.RadioItemIndicator>
        </Menu.RadioItem>
      ))}
    </Menu.RadioGroup>
  )
}

/**
 * Theme dropdown. `icon` (navbars): a square button showing the active
 * theme, sun or moon, switched by the `dark` class on <html> so it is right
 * before hydration too. `field` (menus and sheets): a full-width "Theme ·
 * Dark ▾" row.
 */
export function ThemeMenu({
  variant = "icon",
  className,
}: {
  variant?: "icon" | "field"
  className?: string
}) {
  const { option } = useThemeChoice()

  return (
    <Menu.Root>
      {variant === "icon" ? (
        <Menu.Trigger
          aria-label="Change theme"
          title="Theme"
          className={cn(
            "flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 data-popup-open:bg-muted data-popup-open:text-foreground",
            className
          )}
        >
          <Sun aria-hidden="true" className="size-4 dark:hidden" />
          <Moon aria-hidden="true" className="hidden size-4 dark:block" />
        </Menu.Trigger>
      ) : (
        <Menu.Trigger
          className={cn(
            "flex h-10 w-full items-center gap-2.5 rounded-md px-2.5 text-sm font-medium text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500 data-popup-open:bg-muted",
            className
          )}
        >
          <Palette aria-hidden="true" className="size-4 text-muted-foreground" />
          Theme
          <span className="ml-auto flex items-center gap-1 text-muted-foreground">
            {option?.label}
            <ChevronDown aria-hidden="true" className="size-4" />
          </span>
        </Menu.Trigger>
      )}
      <Menu.Portal>
        <Menu.Positioner
          side={variant === "icon" ? "bottom" : "top"}
          align="end"
          sideOffset={8}
          className="z-60"
        >
          <Menu.Popup className={popupClasses}>
            <ThemeOptions />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

/**
 * The same choices as a "Theme ›" submenu, for use inside an existing menu
 * (profile menu, mobile navigation menu). `itemClassName` matches the
 * parent menu's rows.
 */
export function ThemeSubmenu({ itemClassName }: { itemClassName?: string }) {
  const { option } = useThemeChoice()

  return (
    <Menu.SubmenuRoot>
      <Menu.SubmenuTrigger className={cn(itemClassName, "data-popup-open:bg-muted")}>
        <Palette aria-hidden="true" />
        Theme
        <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
          {option?.label}
          <ChevronRight aria-hidden="true" className="size-3.5!" />
        </span>
      </Menu.SubmenuTrigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={6} className="z-60">
          <Menu.Popup className={popupClasses}>
            <ThemeOptions />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.SubmenuRoot>
  )
}
