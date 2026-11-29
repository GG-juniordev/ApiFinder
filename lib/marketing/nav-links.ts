export type NavLink = {
  label: string
  href: string
  /** Marks the supply-side CTA ("list your item" in the directory pattern). */
  accent?: boolean
}

export const navLinks: NavLink[] = [
  { label: "Features", href: "/#features" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/pricing" },
  // Protected: visitors are sent through /login?next=/submit.
  { label: "Submit API", href: "/submit", accent: true },
]
