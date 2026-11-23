import { Plus } from "lucide-react"

import { PRICING_FAQ } from "@/lib/pricing"

/** Compact billing FAQ (native <details>: keyboard + screen reader friendly). */
export function PricingFaq() {
  return (
    <section
      aria-labelledby="faq-heading"
      className="mx-auto mt-24 grid max-w-5xl grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
    >
      <div>
        <h2
          id="faq-heading"
          className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          Billing questions
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Everything you need to know about plans and payments.
        </p>
      </div>

      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {PRICING_FAQ.map((faq) => (
          <details key={faq.question} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-medium outline-none select-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
              {faq.question}
              <Plus
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45 group-open:text-sky-500 motion-reduce:transition-none"
              />
            </summary>
            <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  )
}
