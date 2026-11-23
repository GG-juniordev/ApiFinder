import type { Metadata } from "next"

import { MarketingShell } from "@/components/marketing/marketing-shell"

export const metadata: Metadata = {
  title: "API Finder — Discover and integrate APIs",
  description:
    "The API directory for every developer. Browse thousands of endpoints, read dynamic documentation, and let a context-aware AI write integration code in Python, Go, Rust, Java, C++, TypeScript, and more.",
}

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <MarketingShell>{children}</MarketingShell>
}
