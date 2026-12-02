"use client"

import { useState } from "react"
import Image from "next/image"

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
 * Official brand favicon on a white tile (brand colors stay legible in both
 * themes), falling back to a colored monogram if the image is missing or
 * fails to load. Self-hosted logos (/logos/*.png) go through next/image, so
 * each tile gets a small WebP/AVIF sized for display instead of the source PNG.
 */
export function ApiLogo({
  name,
  logoUrl,
  className,
  priority = false,
}: ApiLogoProps) {
  // Remember which URL failed, not just "failed": a reused instance (e.g. a
  // list keyed by position) can switch to another API, and must neither keep
  // a stale failure nor render an image for a now-missing URL.
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const failed = !logoUrl || failedUrl === logoUrl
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
        <span className="font-display text-[42cqw] leading-none font-semibold text-white select-none">
          {name.slice(0, 1).toUpperCase()}
        </span>
      ) : logoUrl.startsWith("/") ? (
        <span className="relative size-[62%]">
          <Image
            src={logoUrl}
            alt=""
            fill
            sizes="96px"
            priority={priority}
            draggable={false}
            onError={() => setFailedUrl(logoUrl)}
            className="object-contain"
          />
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- legacy external logo URL (pre self-hosting); not an allowed next/image host
        <img
          src={logoUrl}
          alt=""
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logoUrl)}
          className="size-[62%] object-contain"
        />
      )}
    </span>
  )
}
