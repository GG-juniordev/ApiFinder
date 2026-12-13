import type { Metadata } from "next"

import { FaqAccordion } from "@/components/marketing/faq-accordion"
import { FeatureBento } from "@/components/marketing/feature-bento"
import { FinalCta } from "@/components/marketing/final-cta"
import { Hero } from "@/components/marketing/hero"
import { HowItWorks } from "@/components/marketing/how-it-works"
import { LogoMarquee } from "@/components/marketing/logo-marquee"
import { RecentlyAdded } from "@/components/marketing/recently-added"
import { JsonLd } from "@/components/seo/json-ld"
import { LEGAL } from "@/lib/legal"
import { LANDING_FAQ } from "@/lib/marketing/faq"
import { PLANS } from "@/lib/pricing"
import {
  absoluteUrl,
  shareMetadata,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site"

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  ...shareMetadata({ path: "/" }),
}

/**
 * Organization (publisher), WebSite (+ sitelinks search box),
 * SoftwareApplication with its plans, and FAQPage.
 */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: absoluteUrl("/"),
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/icon.png"),
        width: 452,
        height: 452,
      },
      email: LEGAL.billingEmail,
      // Add official profiles (GitHub, X, LinkedIn, Product Hunt) once live:
      // they help search engines and AI assistants identify the brand.
      sameAs: [] as string[],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: absoluteUrl("/"),
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${absoluteUrl("/explore")}?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: absoluteUrl("/"),
      description: SITE_DESCRIPTION,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      publisher: { "@id": `${SITE_URL}/#organization` },
      offers: PLANS.map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        price: plan.monthlyPrice.toFixed(2),
        priceCurrency: "USD",
        url: absoluteUrl("/pricing"),
        ...(plan.monthlyPrice > 0
          ? {
              priceSpecification: {
                "@type": "UnitPriceSpecification",
                price: plan.monthlyPrice.toFixed(2),
                priceCurrency: "USD",
                billingDuration: "P1M",
                unitCode: "MON",
              },
            }
          : {}),
      })),
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: LANDING_FAQ.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ],
}

/**
 * Conversion-focused landing page, built from working previews of the real
 * product: hero (live Explore + AI Architect export) → logo marquee →
 * recently added APIs (only when there are any) → feature bento → workflow
 * → FAQ → closing CTA. Footer from MarketingShell.
 */
export default function LandingPage() {
  return (
    <>
      <JsonLd data={structuredData} />
      <Hero />
      <LogoMarquee />
      <RecentlyAdded />
      <FeatureBento />
      <HowItWorks />
      <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
        <FaqAccordion
          items={LANDING_FAQ}
          title="Questions developers ask"
          description="What API Finder is, how the skills bundle works, and what's free."
        />
      </div>
      <FinalCta />
    </>
  )
}
