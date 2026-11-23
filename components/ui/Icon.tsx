import Image from "next/image"

import logo from "@/public/favicon.png"
import { cn } from "@/lib/utils"

type IconProps = {
  className?: string
  /** Load immediately — use for above-the-fold placements like the navbar. */
  eager?: boolean
}

/** API Finder logo mark (same artwork as the site favicon). */
export default function Icon({ className, eager = false }: IconProps) {
  return (
    <Image
      src={logo}
      // Decorative: the surrounding link or text provides the accessible name.
      alt=""
      aria-hidden="true"
      // Intrinsic size hint for srcset; the rendered size comes from `className`.
      width={48}
      height={48}
      loading={eager ? "eager" : "lazy"}
      className={cn("object-contain select-none", className)}
      draggable={false}
    />
  )
}
