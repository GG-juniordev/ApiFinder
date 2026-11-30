import { FaqAccordion } from "@/components/marketing/faq-accordion"
import { PRICING_FAQ } from "@/lib/pricing"

/** Billing FAQ on /pricing. */
export function PricingFaq() {
  return (
    <FaqAccordion
      id="pricing-faq"
      items={PRICING_FAQ}
      title="Questions & answers"
      description="Free limits, AI models, billing and API submissions."
      className="mx-auto mt-24 max-w-5xl"
    />
  )
}
