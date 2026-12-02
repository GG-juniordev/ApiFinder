import Link from "next/link"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/**
 * Button-styled link for the marketing surface.
 *
 * Self-contained instead of reusing shadcn's `buttonVariants`. The slate
 * classes follow the theme through the `.marketing` palette remap
 * (app/globals.css); text that must stay dark in both themes (on sky or
 * white fills) uses zinc, which isn't remapped. `inverse` and
 * `outlineInverse` are for the dark closing CTA band.
 */
const base =
  "group/cta inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap outline-none select-none transition-[background-color,border-color,color,box-shadow,translate] duration-200 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-background motion-safe:active:translate-y-px"

const variants = {
  /** Filled brand button; zinc-950 text keeps contrast well above 4.5:1. */
  primary:
    "bg-sky-500 font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_1px_2px_rgb(2_132_199/0.25)] hover:bg-sky-400",
  /** Hairline outline button. */
  secondary:
    "border border-slate-200 bg-white text-slate-900 shadow-[0_1px_2px_rgb(15_23_42/0.05)] hover:border-slate-300 hover:bg-slate-50 dark:bg-card dark:hover:bg-slate-100",
  /** Text-only button. */
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  /** Light button on a dark band. */
  inverse:
    "bg-white font-semibold text-zinc-950 hover:bg-zinc-100 focus-visible:ring-offset-zinc-950",
  /** Outline button on a dark band. */
  outlineInverse:
    "border border-white/20 text-white hover:border-white/40 hover:bg-white/5 focus-visible:ring-offset-zinc-950",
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
export function ctaClasses({ variant = "primary", size = "md" }: CtaStyle = {}) {
  return cn(base, variants[variant], sizes[size])
}

type CtaLinkProps = ComponentProps<typeof Link> & CtaStyle

export function CtaLink({ variant, size, className, ...props }: CtaLinkProps) {
  return <Link className={cn(ctaClasses({ variant, size }), className)} {...props} />
}
