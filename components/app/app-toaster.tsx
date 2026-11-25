"use client"

import { useTheme } from "next-themes"
import { Toaster } from "sonner"

import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

/**
 * App-wide toasts (sonner), styled with the app's surfaces and following the
 * light/dark theme. Use `toast()` / `toast.success()` / `toast.error()` from
 * "sonner" anywhere in the signed-in app.
 */
export function AppToaster() {
  const { resolvedTheme } = useTheme()
  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast: cn(
            marketingFonts,
            "!rounded-xl !border !border-border !bg-popover !font-text !text-popover-foreground !shadow-[0_16px_40px_-16px_rgb(0_0_0/0.4)]"
          ),
          description: "!text-muted-foreground",
          actionButton:
            "!rounded-md !bg-sky-500 !font-semibold !text-zinc-950 hover:!bg-sky-400",
          cancelButton: "!rounded-md !bg-muted !text-foreground",
        },
      }}
    />
  )
}
