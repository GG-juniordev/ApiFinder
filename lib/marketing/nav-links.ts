export type NavLink = {
  label: string
  href: string
  /** Marks the supply-side CTA ("list your item" in the directory pattern). */
  accent?: boolean
}

export const navLinks: NavLink[] = [
  { label: "Features", href: "/#features" },
  { label: "Explore", href: "/#explore" },
  { label: "Pricing", href: "/pricing" },
  { label: "Docs", href: "/docs" },
  { label: "Submit API", href: "/#creators", accent: true },
]
