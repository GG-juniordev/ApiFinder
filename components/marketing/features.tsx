import type { ReactNode } from "react"
import { Bot, FileText, Gauge, LayoutGrid, type LucideIcon } from "lucide-react"

import { ApiLogo } from "@/components/marketing/api-logo"
import { apiCatalog, methodStyles } from "@/lib/marketing/api-catalog"
import { LanguageBadges } from "@/components/marketing/languages"
import { Reveal } from "@/components/marketing/reveal"
import { SectionHeading } from "@/components/marketing/section-heading"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------------ */
/* Bento cell                                                                */
/* ------------------------------------------------------------------------ */

type BentoCellProps = {
  icon: LucideIcon
  label: string
  title: string
  description: string
  visual: ReactNode
  className?: string
  /** Lay the visual beside the copy on large screens instead of below it. */
  horizontal?: boolean
}

function BentoCell({
  icon: Icon,
  label,
  title,
  description,
  visual,
  className,
  horizontal,
}: BentoCellProps) {
  return (
    <article
      className={cn(
        "group relative flex flex-col bg-zinc-950 transition-colors duration-200 hover:bg-zinc-900/40",
        horizontal && "lg:flex-row",
        className
      )}
    >
      {/* Accent rule that draws in on hover */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-sky-500 transition-transform duration-300 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
      />

      <div
        className={cn(
          "p-6 sm:p-8",
          horizontal && "lg:w-[42%] lg:shrink-0 lg:pr-4"
        )}
      >
        <p className="flex items-center gap-2 font-display text-xs font-medium tracking-wider text-sky-400 uppercase">
          <Icon aria-hidden="true" className="size-4" />
          {label}
        </p>
        <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-zinc-50">
          {title}
        </h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-400">
          {description}
        </p>
      </div>

      <div
        className={cn(
          "mt-auto flex-1",
          horizontal && "lg:mt-0 lg:flex lg:items-center"
        )}
      >
        {visual}
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------------ */
/* Visuals                                                                   */
/* ------------------------------------------------------------------------ */

function DiscoveryVisual() {
  const filters = ["All", "Payments", "AI", "Database", "Auth"]

  return (
    <div aria-hidden="true" className="px-6 pb-6 sm:px-8 sm:pb-8">
      <div className="flex flex-wrap gap-1.5">
        {filters.map((filter, i) => (
          <span
            key={filter}
            className={cn(
              "rounded-md border px-2.5 py-1 text-[11px]",
              i === 0
                ? "border-sky-500/40 bg-sky-500/10 font-medium text-sky-300"
                : "border-zinc-800 bg-zinc-950 text-zinc-400"
            )}
          >
            {filter}
          </span>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {apiCatalog.slice(0, 6).map((api, i) => (
          <div
            key={api.name}
            className={cn(
              "flex items-center gap-2.5 rounded-md border border-zinc-800 bg-zinc-950 p-2.5 transition-[translate,box-shadow] duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:shadow-[0_6px_16px_-10px_rgb(0_0_0/0.3)]",
              i >= 4 && "hidden sm:flex"
            )}
            style={{ transitionDelay: `${i * 40}ms` }}
          >
            <ApiLogo api={api} className="size-8 rounded-md text-sm" />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-zinc-100">
                {api.name}
              </p>
              <p className="truncate text-[11px] text-zinc-400">
                {api.protocol} · {api.auth}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function PreviewVisual() {
  const endpoints = [
    { method: "GET", path: "/v1/customers" },
    { method: "POST", path: "/v1/customers" },
    { method: "PATCH", path: "/v1/customers/{id}" },
    { method: "DELETE", path: "/v1/customers/{id}" },
  ] as const

  return (
    <div aria-hidden="true" className="px-6 pb-6 sm:px-8 sm:pb-8">
      <div className="space-y-1 rounded-lg border border-zinc-800 bg-zinc-900/50 p-2">
        {endpoints.map((endpoint, i) => (
          <div
            key={endpoint.method + endpoint.path}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1.5 font-display text-[11px]",
              i === 0 && "bg-zinc-950 ring-1 ring-zinc-800"
            )}
          >
            <span
              className={cn(
                "w-14 rounded px-1.5 py-0.5 text-center text-[10px] font-semibold",
                methodStyles[endpoint.method]
              )}
            >
              {endpoint.method}
            </span>
            <span className="truncate text-zinc-200">{endpoint.path}</span>
          </div>
        ))}
        <div className="mx-2 mt-1 border-t border-zinc-800 pt-2 pb-1 text-[11px] text-zinc-400">
          <span className="font-display text-zinc-100">limit</span>{" "}
          <span className="font-display text-sky-400">integer</span> · Number of
          results, 1–100.
        </div>
      </div>
    </div>
  )
}

function StatVisual() {
  return (
    <div className="px-6 pb-6 sm:px-8 sm:pb-8">
      <p className="font-display text-6xl font-semibold tracking-tighter text-zinc-50">
        10k<span className="text-sky-500">+</span>
      </p>
      <p className="mt-1 text-sm text-zinc-400">endpoints, re-indexed daily</p>
      <ul className="mt-5 flex flex-wrap gap-1.5">
        {["REST", "GraphQL", "gRPC", "WebSocket"].map((protocol) => (
          <li
            key={protocol}
            className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-display text-[11px] text-zinc-300"
          >
            {protocol}
          </li>
        ))}
      </ul>
    </div>
  )
}

function AiVisual() {
  return (
    <div className="w-full px-6 pb-6 sm:px-8 sm:pb-8 lg:py-8 lg:pl-4">
      <div
        aria-hidden="true"
        className="space-y-2.5 rounded-lg border border-zinc-800 bg-zinc-950 p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]"
      >
        <div className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-blue-600 px-3 py-2 text-xs text-white">
          How do I paginate Stripe customers in Go?
        </div>
        <div className="flex gap-2.5">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-sky-500/10 text-sky-400 ring-1 ring-sky-500/30">
            <Bot className="size-3.5" />
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-xs leading-relaxed text-zinc-300">
              The Go SDK handles cursors for you. Iterate with{" "}
              <code className="rounded bg-zinc-800/70 px-1 font-display text-sky-300">
                iter.Next()
              </code>
              :
            </p>
            <pre className="overflow-x-auto rounded-md border border-zinc-800 bg-zinc-900/50 p-2.5 font-display text-[11px] leading-5 text-zinc-200">
              iter <span className="text-zinc-400">:=</span> customer.
              <span className="text-blue-300">List</span>
              <span className="text-zinc-400">(</span>params
              <span className="text-zinc-400">)</span>
              {"\n"}
              <span className="text-violet-300">for</span> iter.
              <span className="text-blue-300">Next</span>() {"{"}
              {"\n"}
              {"    "}
              <span className="text-blue-300">sync</span>(iter.
              <span className="text-blue-300">Customer</span>())
              <span className="ml-0.5 inline-block h-3 w-1.5 translate-y-0.5 bg-sky-500 motion-safe:animate-caret-blink" />
              {"\n"}
              {"}"}
            </pre>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-xs text-zinc-400">Same answer, any language</p>
        <LanguageBadges limit={7} active="Go" />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Section                                                                   */
/* ------------------------------------------------------------------------ */

export function Features() {
  return (
    <section
      id="features"
      className="scroll-mt-16 border-b border-zinc-800 bg-zinc-900/50"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeading
          index="02"
          eyebrow="Features"
          title="Everything you need to ship integrations faster"
          description="Web, backend, mobile, data, or embedded: whatever you build, API Finder turns discovery, documentation, and integration into one focused workflow."
        />

        {/* Hairline bento: 1px gaps over a slate background draw the grid */}
        <Reveal className="mt-14">
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-zinc-800 bg-zinc-800 shadow-[0_1px_2px_rgb(0_0_0/0.04)] md:grid-cols-6">
            <BentoCell
              className="md:col-span-4"
              icon={LayoutGrid}
              label="Discovery"
              title="Mobbin-style Discovery"
              description="Browse a visual, highly structured catalog. Filter by category, protocol, and auth method to find the right API in seconds, not tabs."
              visual={<DiscoveryVisual />}
            />
            <BentoCell
              className="md:col-span-2"
              icon={FileText}
              label="Docs"
              title="Dynamic Previews"
              description="Clean, auto-generated documentation for every endpoint."
              visual={<PreviewVisual />}
            />
            <BentoCell
              className="md:col-span-2"
              icon={Gauge}
              label="Coverage"
              title="Every protocol, one index"
              description="Specs are parsed and normalized, so everything reads the same."
              visual={<StatVisual />}
            />
            <BentoCell
              horizontal
              className="md:col-span-4"
              icon={Bot}
              label="AI Workspace"
              title="Dedicated AI Workspace"
              description="An AI that reads the docs for you. Ask questions in context and get production-ready integration code in any language: Python, Go, Rust, Java, C++, TypeScript, and more."
              visual={<AiVisual />}
            />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
