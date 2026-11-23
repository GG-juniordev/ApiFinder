"use client"

import { useState } from "react"

import { cn } from "@/lib/utils"

/** Deterministic, pleasant hue per API name for the monogram fallback. */
function monogramHue(name: string) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return hash % 360
}

type ApiLogoProps = {
  name: string
  logoUrl: string | null
  /** Tile size class (e.g. "size-16"). The image is ~62% of the tile. */
  className?: string
  /** Eager-load logos that are above the fold. */
  priority?: boolean
}

/**
 * Real brand logo on a white tile (brand colors stay legible in both
 * themes), falling back to a colored monogram if the image is missing or
 * fails to load.
 */
export function ApiLogo({
  name,
  logoUrl,
  className,
  priority = false,
}: ApiLogoProps) {
  const [failed, setFailed] = useState(!logoUrl)
  const hue = monogramHue(name)

  return (
    <span
      aria-hidden="true"
      className={cn(
        "@container relative flex shrink-0 items-center justify-center overflow-hidden rounded-[22%] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.08),inset_0_0_0_1px_rgb(0_0_0/0.06)]",
        className
      )}
      style={
        failed
          ? {
              background: `linear-gradient(135deg, hsl(${hue} 75% 58%), hsl(${(hue + 40) % 360} 70% 45%))`,
            }
          : undefined
      }
    >
      {failed ? (
        <span className="font-display text-[42cqw] leading-none font-bold text-white select-none">
          {name.slice(0, 1).toUpperCase()}
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- external SVG/ICO logos; next/image would require allowing SVG optimization for third-party hosts
        <img
          src={logoUrl!}
          alt=""
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-[62%] object-contain"
        />
      )}
    </span>
  )
}
