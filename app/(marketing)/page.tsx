import { FeatureBento } from "@/components/marketing/feature-bento"
import { FinalCta } from "@/components/marketing/final-cta"
import { Hero } from "@/components/marketing/hero"
import { HowItWorks } from "@/components/marketing/how-it-works"
import { LogoMarquee } from "@/components/marketing/logo-marquee"

/**
 * Conversion-focused landing page, built from working previews of the real
 * product: hero (live Explore + AI Architect) → logo marquee → feature
 * bento → how it works → closing CTA. The footer comes from MarketingShell.
 */
export default function LandingPage() {
  return (
    <>
      <Hero />
      <LogoMarquee />
      <FeatureBento />
      <HowItWorks />
      <FinalCta />
    </>
  )
}
