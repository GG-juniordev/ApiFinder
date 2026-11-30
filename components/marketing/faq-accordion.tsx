"use client"

import { useId, useState } from "react"
import { Plus } from "lucide-react"

import { cn } from "@/lib/utils"

export type FaqItem = { question: string; answer: string }

/**
 * Single-open FAQ accordion. Every answer stays in the DOM (collapsed with
 * a grid-rows transition and `inert`), so crawlers and the FAQPage
 * structured data see the same text visitors can open. Token-based colors,
 * so it works in the marketing shell and the app shell.
 */
export function FaqAccordion({
  items,
  title,
  description,
  id = "faq",
  className,
}: {
  items: readonly FaqItem[]
  title: string
  description?: string
  /** Section id (anchor target), also prefixes the heading id. */
  id?: string
  className?: string
}) {
  const [open, setOpen] = useState<number | null>(0)
  const baseId = useId()

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn(
        "grid scroll-mt-20 grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
        className
      )}
    >
      <div>
        <h2
          id={`${id}-heading`}
          className="font-display text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.035em] text-balance sm:text-[2.125rem]"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {items.map((faq, i) => {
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
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-medium outline-none select-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset"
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
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                inert={!expanded}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                )}
              >
                <div className="overflow-hidden">
                  <p className="px-5 pb-5 text-sm leading-relaxed text-pretty text-muted-foreground">
                    {faq.answer}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
