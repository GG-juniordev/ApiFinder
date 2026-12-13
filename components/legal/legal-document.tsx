import type { ReactNode } from "react"
import Link from "next/link"

import { LegalToc } from "@/components/legal/legal-toc"
import { LEGAL, formatLegalDate } from "@/lib/legal"
import { cn } from "@/lib/utils"

export type LegalSection = {
  id: string
  title: string
  content: ReactNode
}

/**
 * Shared long-form layout for /privacy, /terms and the guides (marketing
 * surface): title, last-updated date, a sticky scroll-spy table of contents
 * on large screens and numbered sections with readable typography.
 */
export function LegalDocument({
  eyebrow,
  title,
  intro,
  sections,
  related,
  updated = LEGAL.effectiveDate,
  footer,
}: {
  eyebrow: string
  title: string
  intro: ReactNode
  sections: LegalSection[]
  related: { href: string; label: string }
  /** ISO date for "Last updated" (default: the legal documents' date). */
  updated?: string
  /** Replaces the closing "Questions? Email…" paragraph. */
  footer?: ReactNode
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-14 pb-24 sm:px-6 sm:pt-20">
      <header className="max-w-3xl border-b border-slate-200/80 pb-10">
        <p className="text-sm font-medium text-sky-700">{eyebrow}</p>
        <h1 className="mt-3 font-display text-3xl leading-[1.1] font-semibold tracking-[-0.04em] text-balance text-slate-950 sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 text-sm text-slate-500">
          Last updated{" "}
          <time dateTime={updated}>{formatLegalDate(updated)}</time>
        </p>
        <div className="mt-6 max-w-[68ch] text-base leading-relaxed text-pretty text-slate-600">
          {intro}
        </div>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[14rem_minmax(0,1fr)]">
        {/* Table of contents (scroll-spy) */}
        <LegalToc
          sections={sections.map(({ id, title }) => ({ id, title }))}
          related={related}
        />

        {/* Body */}
        <article className="max-w-[68ch] min-w-0">
          {sections.map((section, i) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className={cn(
                "scroll-mt-24 py-8",
                i > 0 && "border-t border-slate-200/80"
              )}
            >
              <h2
                id={`${section.id}-title`}
                className="flex items-baseline gap-3 font-display text-lg font-semibold tracking-[-0.02em] text-slate-950 sm:text-xl"
              >
                <span className="text-sm text-sky-600 tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {section.title}
              </h2>
              <div className="legal-prose mt-4">{section.content}</div>
            </section>
          ))}

          {footer ?? (
            <p className="mt-6 border-t border-slate-200/80 pt-8 text-sm text-slate-600">
              Questions? Email{" "}
              <a
                href={`mailto:${LEGAL.contactEmail}`}
                className="font-medium text-slate-950 underline decoration-slate-300 underline-offset-4 hover:text-sky-700 hover:decoration-sky-400"
              >
                {LEGAL.contactEmail}
              </a>
              . See also our{" "}
              <Link
                href={related.href}
                className="font-medium text-slate-950 underline decoration-slate-300 underline-offset-4 hover:text-sky-700 hover:decoration-sky-400"
              >
                {related.label}
              </Link>
              .
            </p>
          )}
        </article>
      </div>
    </div>
  )
}
