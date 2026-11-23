import { Plus } from "lucide-react"

import { Reveal } from "@/components/marketing/reveal"
import { SectionHeading } from "@/components/marketing/section-heading"

const faqs = [
  {
    question: "What is API Finder?",
    answer:
      "A visual, highly structured directory for discovering, exploring, and testing APIs. Every listing comes with clean, auto-generated documentation and a dedicated AI workspace that helps you integrate it faster.",
  },
  {
    question: "Is it only for web developers?",
    answer:
      "No. API Finder is built for every developer: web, backend, mobile, data, and embedded. The AI workspace generates integration code in Python, Go, Rust, Java, C++, TypeScript, C#, Kotlin, Swift, Ruby, PHP, and more.",
  },
  {
    question: "Can I use it for free?",
    answer:
      "Yes. The Explorer plan is free forever and includes basic API browsing, dynamic documentation previews, and 10 AI chats per month. Upgrade to Pro for an unlimited AI workspace.",
  },
  {
    question: "How does the AI workspace know about an API?",
    answer:
      "It is context-aware: it reads the documentation of the API you are viewing, so its answers and generated code are grounded in that API's endpoints, parameters, and auth.",
  },
  {
    question: "Where are my team's API keys stored?",
    answer:
      "The Team plan includes an API key vault, so shared keys live in one place alongside your shared workspaces and custom collections.",
  },
  {
    question: "I built an API. How do I get it listed?",
    answer:
      "Submit it to the directory. You can also run targeted ads to reach developers exactly when they are searching for solutions like yours.",
  },
]

export function Faq() {
  return (
    <section
      id="faq"
      className="scroll-mt-16 border-b border-zinc-800 bg-zinc-900/50"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            index="04"
            eyebrow="FAQ"
            title="Questions, answered."
            description="Everything you need to know before you start exploring."
          />
        </div>

        <Reveal>
          <div className="divide-y divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
            {faqs.map((faq) => (
              <details key={faq.question} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-medium text-zinc-50 outline-none select-none hover:bg-zinc-900/50 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <Plus
                    aria-hidden="true"
                    className="size-4 shrink-0 text-zinc-400 transition-transform duration-200 group-open:rotate-45 group-open:text-sky-400 motion-reduce:transition-none"
                  />
                </summary>
                <p className="px-5 pb-5 text-sm leading-relaxed text-zinc-400">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
