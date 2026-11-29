"use client"

import { motion } from "motion/react"

import { EASE_OUT, REVEAL_VIEWPORT } from "@/components/marketing/reveal"
import { SectionHeading } from "@/components/marketing/section-heading"

const STEPS = [
  {
    title: "Describe your project",
    body: "Tell the AI Architect what you're building, plus your language, package manager and budget.",
  },
  {
    title: "Compare the options",
    body: "Get two free picks and one best-value pick side by side, with pricing, SDKs and trade-offs.",
  },
  {
    title: "Copy the prompt, grab the keys",
    body: "Paste one setup prompt into your coding agent, then open each provider's key page in one click.",
  },
]

/** A real sequence, so it's numbered; the rule draws once to show the order. */
export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="scroll-mt-16 border-t border-zinc-800/80 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          title="Three steps from idea to integration"
          titleId="how-title"
        />

        <motion.ol
          initial="hidden"
          whileInView="show"
          viewport={REVEAL_VIEWPORT}
          variants={{ show: { transition: { staggerChildren: 0.12 } } }}
          className="relative mt-14 grid gap-12 md:grid-cols-3 md:gap-8"
        >
          {/* Sequence rule: across the top on desktop */}
          <motion.span
            aria-hidden="true"
            variants={{
              hidden: { scaleX: 0 },
              show: {
                scaleX: 1,
                transition: { duration: 0.9, ease: EASE_OUT },
              },
            }}
            className="absolute top-0 right-0 left-0 hidden h-px origin-left bg-zinc-700 md:block"
          />

          {STEPS.map((step, i) => (
            <motion.li
              key={step.title}
              variants={{
                hidden: { opacity: 0 },
                show: { opacity: 1, transition: { duration: 0.5 } },
              }}
              className="relative border-l border-zinc-800 pl-5 md:border-l-0 md:pt-8 md:pl-0"
            >
              <span
                aria-hidden="true"
                className="absolute top-0 left-0 hidden size-1.75 -translate-y-0.75 rounded-full bg-sky-500 md:block"
              />
              <p className="text-sm font-medium text-sky-400 tabular-nums">
                Step {i + 1}
              </p>
              <h3 className="mt-2 text-lg font-semibold tracking-tight text-zinc-50">
                {step.title}
              </h3>
              <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-zinc-400">
                {step.body}
              </p>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  )
}
