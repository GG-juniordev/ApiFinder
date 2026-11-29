import type { ReactNode } from "react"
import Link from "next/link"

import { LEGAL, formatLegalDate } from "@/lib/legal"
import { cn } from "@/lib/utils"

export type LegalSection = {
  id: string
  title: string
  content: ReactNode
}

/**
 * Shared layout for /privacy and /terms (dark marketing surface): title,
 * last-updated date, a sticky table of contents on large screens and
 * numbered sections with readable legal typography.
 */
export function LegalDocument({
  eyebrow,
  title,
  intro,
  sections,
  related,
}: {
  eyebrow: string
  title: string
  intro: ReactNode
  sections: LegalSection[]
  related: { href: string; label: string }
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-14 pb-24 sm:px-6 sm:pt-20">
      <header className="max-w-3xl border-b border-zinc-800 pb-10">
        <p className="text-sm font-medium text-zinc-400">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-balance text-zinc-50 sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 text-sm text-zinc-500">
          Last updated{" "}
          <time dateTime={LEGAL.effectiveDate}>
            {formatLegalDate(LEGAL.effectiveDate)}
          </time>
        </p>
        <div className="mt-6 max-w-[68ch] text-base leading-relaxed text-pretty text-zinc-300">
          {intro}
        </div>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[14rem_minmax(0,1fr)]">
        {/* Table of contents */}
        <nav aria-label="On this page" className="hidden lg:block">
          <div className="sticky top-24">
            <p className="text-sm font-medium text-zinc-300">On this page</p>
            <ol className="mt-4 space-y-1 border-l border-zinc-800">
              {sections.map((section, i) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="-ml-px flex gap-2 border-l border-transparent py-1 pl-4 text-[13px] text-zinc-400 transition-colors outline-none hover:border-sky-500 hover:text-zinc-50 focus-visible:text-zinc-50 focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    <span className="text-zinc-600 tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
            <Link
              href={related.href}
              className="mt-8 inline-flex rounded-sm text-[13px] font-medium text-sky-400 outline-none hover:text-sky-300 focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {related.label}
            </Link>
          </div>
        </nav>

        {/* Body */}
        <article className="max-w-[68ch] min-w-0">
          {sections.map((section, i) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className={cn(
                "scroll-mt-24 py-8",
                i > 0 && "border-t border-zinc-800/80"
              )}
            >
              <h2
                id={`${section.id}-title`}
                className="flex items-baseline gap-3 text-lg font-semibold tracking-tight text-zinc-50 sm:text-xl"
              >
                <span className="text-sm text-sky-400 tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {section.title}
              </h2>
              <div className="legal-prose mt-4">{section.content}</div>
            </section>
          ))}

          <p className="mt-6 border-t border-zinc-800 pt-8 text-sm text-zinc-400">
            Questions? Email{" "}
            <a
              href={`mailto:${LEGAL.contactEmail}`}
              className="font-medium text-zinc-100 underline underline-offset-4 hover:text-sky-300"
            >
              {LEGAL.contactEmail}
            </a>
            . See also our{" "}
            <Link
              href={related.href}
              className="font-medium text-zinc-100 underline underline-offset-4 hover:text-sky-300"
            >
              {related.label}
            </Link>
            .
          </p>
        </article>
      </div>
    </div>
  )
}
