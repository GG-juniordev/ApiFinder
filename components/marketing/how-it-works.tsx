"use client"

import { motion, useReducedMotion } from "motion/react"

import { EASE_OUT, REVEAL_VIEWPORT } from "@/components/marketing/reveal"
import { SectionHeading } from "@/components/marketing/section-heading"

const STEPS = [
  {
    title: "Describe your stack & budget",
    body: "Tell the AI Architect what you're building, then pick your language, package manager and budget tier.",
  },
  {
    title: "Compare APIs & grab keys",
    body: "See two free picks and one best-value pick side by side, then open each provider's key page in one click.",
  },
  {
    title: "Download Agent Skills (.zip) & build",
    body: "Drop the bundle in your repo root. Claude Code, Cursor and Windsurf now know every API in your stack.",
  },
]

/** Seconds for the rule to cross all three steps. */
const DRAW = 1.2
/** When the rule reaches step i (its node sits at the start of each third). */
const reach = (i: number) => (DRAW * i) / STEPS.length + 0.05

/**
 * A real sequence, so it's numbered. One orchestrated moment: the rule
 * draws across (down on phones), and each step's node lights and its text
 * resolves as the rule reaches it.
 */
export function HowItWorks() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="scroll-mt-16 border-t border-slate-200/80 bg-slate-50/60 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading title="From Idea to Configured Repo in 60 Seconds" titleId="how-title" />

        <motion.ol
          initial="hidden"
          whileInView="show"
          viewport={REVEAL_VIEWPORT}
          className="relative mt-14 grid gap-12 pl-7 md:grid-cols-3 md:gap-8 md:pl-0"
        >
          {/* Track + drawn rule: across the top on desktop, down the left on phones. */}
          <span aria-hidden="true" className="absolute top-0 bottom-0 left-[4.5px] w-px bg-slate-200 md:right-0 md:bottom-auto md:left-0 md:h-px md:w-auto" />
          <motion.span
            aria-hidden="true"
            variants={{
              hidden: { scaleX: 0 },
              show: { scaleX: 1, transition: { duration: DRAW, ease: "linear" } },
            }}
            className="absolute top-0 right-0 left-0 hidden h-px origin-left bg-linear-to-r from-sky-500 to-sky-300 md:block"
          />
          <motion.span
            aria-hidden="true"
            variants={{
              hidden: { scaleY: 0 },
              show: { scaleY: 1, transition: { duration: DRAW, ease: "linear" } },
            }}
            className="absolute top-0 bottom-0 left-[4.5px] w-px origin-top bg-linear-to-b from-sky-500 to-sky-300 md:hidden"
          />

          {STEPS.map((step, i) => (
            <li key={step.title} className="relative md:pt-9">
              {/* Node: a gray dot that grows, with the lit sky dot (and its
                  halo) fading in on top. Colors are classes, not animated
                  values, so they follow the theme. */}
              <motion.span
                aria-hidden="true"
                variants={{
                  hidden: { scale: 0.6 },
                  show: {
                    scale: 1,
                    transition: reduceMotion
                      ? { duration: 0 }
                      : { delay: reach(i), type: "spring", stiffness: 420, damping: 18 },
                  },
                }}
                className="absolute top-1 -left-7 size-2.5 rounded-full bg-slate-300 md:top-0 md:left-0 md:-translate-y-[4.5px]"
              >
                <motion.span
                  variants={{
                    hidden: { opacity: 0 },
                    show: {
                      opacity: 1,
                      transition: { delay: reduceMotion ? 0 : reach(i), duration: reduceMotion ? 0 : 0.25 },
                    },
                  }}
                  className="absolute inset-0 rounded-full bg-sky-500 ring-[5px] ring-sky-100 dark:ring-sky-500/20"
                />
              </motion.span>
              <motion.div
                variants={{
                  hidden: { opacity: 0.25, y: reduceMotion ? 0 : 6 },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: { delay: reduceMotion ? 0 : reach(i) + 0.05, duration: 0.5, ease: EASE_OUT },
                  },
                }}
              >
                <p className="font-display text-sm font-medium text-sky-700 tabular-nums">Step {i + 1}</p>
                <h3 className="mt-2 font-display text-[17px] font-semibold tracking-[-0.02em] text-slate-950">
                  {step.title}
                </h3>
                <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-slate-600">{step.body}</p>
              </motion.div>
            </li>
          ))}
        </motion.ol>
      </div>
    </section>
  )
}
