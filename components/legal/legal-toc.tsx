"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { motion } from "motion/react"

import { cn } from "@/lib/utils"

/** Distance from the viewport top where a section counts as "being read". */
const READING_LINE = 140

/**
 * "On this page" for the legal documents, with scroll-spy: the section
 * being read is highlighted and an azure marker slides along the rail to
 * it. The current section is the last one whose top has passed the reading
 * line; at the very bottom of the page it's the last section (short final
 * sections never reach the line otherwise).
 */
export function LegalToc({
  sections,
  related,
}: {
  sections: { id: string; title: string }[]
  related: { href: string; label: string }
}) {
  const [active, setActive] = useState<string | null>(sections[0]?.id ?? null)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      if (atBottom) {
        setActive(sections.at(-1)?.id ?? null)
        return
      }
      let current = sections[0]?.id ?? null
      for (const { id } of sections) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= READING_LINE) current = id
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [sections])

  return (
    <nav aria-label="On this page" className="hidden lg:block">
      <div className="sticky top-24">
        <p className="text-sm font-semibold text-slate-900">On this page</p>
        <ol className="mt-4 space-y-1 border-l border-slate-200">
          {sections.map((section, i) => {
            const current = section.id === active
            return (
              <li key={section.id} className="relative">
                {current && (
                  <motion.span
                    layoutId="legal-toc-marker"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    className="absolute inset-y-1 -left-px w-0.5 rounded-full bg-sky-500"
                  />
                )}
                <a
                  href={`#${section.id}`}
                  aria-current={current ? "location" : undefined}
                  onClick={() => setActive(section.id)}
                  className={cn(
                    "flex gap-2 py-1 pl-4 text-[13px] transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    current
                      ? "font-medium text-slate-950"
                      : "text-slate-500 hover:text-slate-900"
                  )}
                >
                  <span
                    className={cn(
                      "tabular-nums transition-colors duration-200",
                      current ? "text-sky-600" : "text-slate-400"
                    )}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </a>
              </li>
            )
          })}
        </ol>
        <Link
          href={related.href}
          className="mt-8 inline-flex rounded-sm text-[13px] font-medium text-sky-700 outline-none hover:text-sky-800 focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          {related.label}
        </Link>
      </div>
    </nav>
  )
}
