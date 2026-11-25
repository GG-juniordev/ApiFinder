"use client"

import { useSyncExternalStore } from "react"
import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"

export const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const

type ThemeValue = (typeof THEME_OPTIONS)[number]["value"]

const noSubscribe = () => () => {}

/**
 * Inline Light / Dark / System switch (profile menu). next-themes only knows
 * the theme after mount, so nothing is selected during SSR and hydration.
 */
export function ThemeSegmented({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false)
  const current = mounted ? (theme ?? "system") : null

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn("inline-flex rounded-lg border bg-muted/40 p-0.5", className)}
    >
      {THEME_OPTIONS.map(({ value, label, icon: OptionIcon }) => {
        const active = current === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setTheme(value satisfies ThemeValue)}
            className={cn(
              "flex h-7 w-8 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
              active
                ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <OptionIcon aria-hidden="true" className="size-3.5" />
          </button>
        )
      })}
    </div>
  )
}
