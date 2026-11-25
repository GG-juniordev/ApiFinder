"use client"

import { useMemo, useState } from "react"

import { ApiLogo } from "@/components/app/api-logo"
import { cn } from "@/lib/utils"

const DOMAIN_PATTERN = /^[a-z0-9.-]+\.[a-z]{2,}$/i
const SLUG_PATTERN = /^[a-z0-9]+$/

/**
 * Logo for an API that isn't in the catalog: Simple Icons brand mark, then
 * the site favicon (Google's favicon service), then the colored monogram.
 */
export function WebApiLogo({
  name,
  domain,
  simpleIconsSlug,
  className,
}: {
  name: string
  domain?: string | null
  simpleIconsSlug?: string | null
  className?: string
}) {
  const candidates = useMemo(() => {
    const list: string[] = []
    const slug = simpleIconsSlug?.toLowerCase().trim()
    if (slug && SLUG_PATTERN.test(slug))
      list.push(`https://cdn.simpleicons.org/${slug}`)
    const host = domain
      ?.trim()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
    if (host && DOMAIN_PATTERN.test(host))
      list.push(
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`
      )
    return list
  }, [domain, simpleIconsSlug])

  const [index, setIndex] = useState(0)
  const src = candidates[index]

  if (!src) return <ApiLogo name={name || "?"} logoUrl={null} className={className} />

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-[22%] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.08),inset_0_0_0_1px_rgb(0_0_0/0.06)]",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- third-party logo hosts, not next/image domains */}
      <img
        key={src}
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setIndex((i) => i + 1)}
        className="size-[62%] object-contain"
      />
    </span>
  )
}
