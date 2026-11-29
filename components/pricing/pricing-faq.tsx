"use client"

import { useId, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Plus } from "lucide-react"

import { PRICING_FAQ } from "@/lib/pricing"
import { cn } from "@/lib/utils"

/** Billing FAQ: single-open accordion with animated height. */
export function PricingFaq() {
  const [open, setOpen] = useState<number | null>(0)
  const reduceMotion = useReducedMotion()
  const baseId = useId()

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
          Questions & answers
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Free limits, AI models, billing and API submissions.
        </p>
      </div>

      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {PRICING_FAQ.map((faq, i) => {
          const expanded = open === i
          const buttonId = `${baseId}-q${i}`
          const panelId = `${baseId}-a${i}`
          return (
            <div key={faq.question}>
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setOpen(expanded ? null : i)}
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium outline-none select-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset"
                >
                  {faq.question}
                  <Plus
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                      expanded && "rotate-45 text-sky-500"
                    )}
                  />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="px-5 pb-5 text-sm leading-relaxed text-pretty text-muted-foreground">
                      {faq.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </section>
  )
}
