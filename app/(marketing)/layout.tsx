import type { Metadata } from "next"

import { MarketingShell } from "@/components/marketing/marketing-shell"

export const metadata: Metadata = {
  title: "API Finder — Find the right APIs. Ship your stack in minutes.",
  description:
    "A Mobbin-style directory of 250+ curated APIs with direct “Get API Key” links, plus a Claude-powered AI Architect that recommends a stack for your language and package manager and writes the setup prompt for your coding agent.",
}

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <MarketingShell>{children}</MarketingShell>
}
