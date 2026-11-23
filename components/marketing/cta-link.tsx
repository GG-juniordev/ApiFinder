import Link from "next/link"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/**
 * Button-styled link for the (dark-only) marketing surface.
 *
 * Intentionally self-contained instead of reusing shadcn's `buttonVariants`:
 * those carry `dark:` variants that would activate under the app's root
 * `.dark` class or flip with the theme hotkey; marketing is always dark.
 */
const base =
  "group/cta inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap outline-none select-none transition-[background-color,border-color,color,box-shadow,translate] duration-200 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 motion-safe:active:translate-y-px"

const variants = {
  /** Filled brand button. blue-600 keeps white text above 4.5:1 contrast. */
  primary:
    "bg-sky-500 font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] hover:bg-sky-400",
  /** Hairline outline button. */
  secondary:
    "border border-zinc-700 bg-zinc-950 text-zinc-100 hover:border-zinc-600 hover:bg-zinc-900/50",
  /** Text-only button. */
  ghost: "text-zinc-300 hover:bg-zinc-800/70 hover:text-zinc-50",
} as const

const sizes = {
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-5 text-[15px]",
} as const

type CtaStyle = {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
}

/** Class string for elements that should look like a CTA (e.g. a submit button). */
export function ctaClasses({
  variant = "primary",
  size = "md",
}: CtaStyle = {}) {
  return cn(base, variants[variant], sizes[size])
}

type CtaLinkProps = ComponentProps<typeof Link> & CtaStyle

export function CtaLink({ variant, size, className, ...props }: CtaLinkProps) {
  return (
    <Link className={cn(ctaClasses({ variant, size }), className)} {...props} />
  )
}
