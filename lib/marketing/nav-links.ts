export type NavLink = {
  label: string
  href: string
  /** Marks the supply-side CTA ("list your item" in the directory pattern). */
  accent?: boolean
}

export const navLinks: NavLink[] = [
  { label: "Explore", href: "/explore" },
  // Protected: visitors are sent through /login?next=/ai.
  { label: "AI Architect", href: "/ai" },
  { label: "Features", href: "/#features" },
  { label: "Pricing", href: "/pricing" },
  // Protected: visitors are sent through /login?next=/submit.
  { label: "Submit API", href: "/submit", accent: true },
]
