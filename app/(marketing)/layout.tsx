import { MarketingShell } from "@/components/marketing/marketing-shell"

/** Public marketing pages ("/", /privacy, /terms). Metadata lives per page. */
export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <MarketingShell>{children}</MarketingShell>
}
