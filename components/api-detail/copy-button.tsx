"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Copy } from "lucide-react"

import { cn } from "@/lib/utils"

/** Fallback for browsers/contexts without the async Clipboard API. */
function legacyCopy(text: string) {
  const area = document.createElement("textarea")
  area.value = text
  area.setAttribute("readonly", "")
  area.style.position = "fixed"
  area.style.opacity = "0"
  document.body.appendChild(area)
  area.select()
  const ok = document.execCommand("copy")
  area.remove()
  return ok
}

/**
 * Icon button that copies `value` and confirms with a check mark. The result
 * is announced to screen readers through a polite live region.
 */
export function CopyButton({
  value,
  label,
  className,
  tone = "default",
}: {
  value: string
  /** Accessible name, e.g. "Copy install command". */
  label: string
  className?: string
  /** `onDark` for buttons placed on the always-dark code surfaces. */
  tone?: "default" | "onDark"
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle")
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    let ok = false
    try {
      await navigator.clipboard.writeText(value)
      ok = true
    } catch {
      ok = legacyCopy(value)
    }
    setStatus(ok ? "copied" : "failed")
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus("idle"), 1800)
  }

  const copied = status === "copied"

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={label}
        title={copied ? "Copied" : label}
        className={cn(
          "relative inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
          // Extend the hit area to 40px without growing the visual footprint.
          "after:absolute after:-inset-1",
          tone === "onDark"
            ? "text-zinc-400 hover:bg-white/10 hover:text-zinc-50"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
          className
        )}
      >
        {copied ? (
          <Check
            aria-hidden="true"
            className={cn(
              "size-4 motion-safe:animate-in motion-safe:zoom-in-75",
              tone === "onDark"
                ? "text-emerald-400"
                : "text-emerald-600 dark:text-emerald-400"
            )}
          />
        ) : (
          <Copy aria-hidden="true" className="size-4" />
        )}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {status === "copied"
          ? "Copied to clipboard"
          : status === "failed"
            ? "Copy failed"
            : ""}
      </span>
    </>
  )
}
