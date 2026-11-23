import { ApiCreators } from "@/components/marketing/api-creators"
import { Discovery } from "@/components/marketing/discovery"
import { Faq } from "@/components/marketing/faq"
import { Features } from "@/components/marketing/features"
import { Hero } from "@/components/marketing/hero"
import { Pricing } from "@/components/marketing/pricing"

/**
 * Marketplace / Directory landing pattern:
 * search-focused hero → categories & featured listings → features →
 * pricing → FAQ → supply-side CTA ("Submit your API").
 */
export default function LandingPage() {
  return (
    <>
      <Hero />
      <Discovery />
      <Features />
      <Pricing />
      <Faq />
      <ApiCreators />
    </>
  )
}
