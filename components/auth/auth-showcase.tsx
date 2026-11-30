import { Check, Download, FolderArchive, KeyRound, Layers, Sparkles } from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import { CATALOG_SIZE_LABEL, showcaseApi } from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

const HIGHLIGHTS = [
  `${CATALOG_SIZE_LABEL} curated APIs with direct key links`,
  "AI Solutions Architect for your language, package manager and budget",
  "1-click Cursor & Claude Code Skills, with MCP configs",
]

const STACK = [
  { slug: "supabase", tier: "Free", why: "Auth + Postgres" },
  { slug: "resend", tier: "Free", why: "Transactional email" },
  { slug: "stripe", tier: "Best value", why: "Payments" },
] as const

const TREE = [
  { path: ".claude/skills/", note: "3 skills" },
  { path: ".cursor/rules/", note: "3 rules" },
  { path: ".mcp.json", note: "Stripe, Supabase" },
  { path: ".env.example", note: "4 keys" },
] as const

/**
 * Right-hand panel on /login and /signup: a still of the product's core
 * outcome (a Project Stack exported as an Agent Skills .zip) and three
 * plain reasons to sign up. Light slate/azure, decorative visuals hidden
 * from assistive tech; the highlights are real text.
 */
export function AuthShowcase() {
  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-slate-50 p-10 xl:p-14">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(203_213_225/0.45)_1px,transparent_1px),linear-gradient(to_bottom,rgb(203_213_225/0.45)_1px,transparent_1px)] mask-[radial-gradient(ellipse_75%_60%_at_60%_35%,black,transparent)] bg-size-[40px_40px]"
      />
      <div aria-hidden="true" className="absolute top-1/4 left-1/2 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-sky-300/35 blur-3xl" />

      {/* Product still */}
      <div aria-hidden="true" className="flex flex-1 items-center justify-center py-6">
        <div className="relative w-full max-w-md">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_24px_60px_-30px_rgb(15_23_42/0.35)]">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
                <Layers className="size-3.5 text-sky-500" />
                Project Stack
              </p>
              <span className="flex items-center gap-1 text-[11px] text-slate-500">
                <Sparkles className="size-3 text-sky-500" />
                AI Architect
              </span>
            </div>
            <ul className="mt-3 space-y-2">
              {STACK.map((pick) => {
                const api = showcaseApi(pick.slug)
                return (
                  <li
                    key={pick.slug}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg border px-2.5 py-2",
                      pick.tier === "Best value" ? "border-sky-300 bg-sky-50/50" : "border-slate-200/80"
                    )}
                  >
                    <ApiLogo name={api.name} logoUrl={api.logoUrl} className="size-7" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-slate-900">{api.name}</span>
                      <span className="block truncate text-[11px] text-slate-500">{pick.why}</span>
                    </span>
                    <span
                      className={cn(
                        "text-[11px] font-semibold",
                        pick.tier === "Free" ? "text-emerald-700" : "text-sky-700"
                      )}
                    >
                      {pick.tier}
                    </span>
                    <span className="inline-flex h-6 items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 text-[10px] font-medium text-slate-600">
                      <KeyRound className="size-2.5" />
                      Get Key
                    </span>
                  </li>
                )
              })}
            </ul>
            <div className="mt-3 flex h-9 items-center justify-center gap-2 rounded-lg bg-sky-500 text-xs font-semibold text-slate-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]">
              <Download className="size-3.5" />
              Download Agent Skills (.zip)
            </div>
          </div>

          <div className="relative -mt-3 ml-auto w-[86%] translate-x-4 rounded-xl bg-zinc-950 px-4 py-3 font-display text-[11px] leading-[1.8] shadow-[0_24px_50px_-24px_rgb(15_23_42/0.6)] ring-1 ring-black/5">
            <p className="flex items-center gap-1.5 text-zinc-300">
              <FolderArchive className="size-3 text-violet-400" />
              apifinder-stack-skills.zip
            </p>
            {TREE.map((row, i) => (
              <p key={row.path} className="flex gap-2 whitespace-nowrap">
                <span className="text-zinc-600">{i === TREE.length - 1 ? "└─" : "├─"}</span>
                <span className="text-sky-300">{row.path}</span>
                <span className="truncate text-zinc-500">{row.note}</span>
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Copy */}
      <div className="max-w-md">
        <p className="font-display text-2xl leading-[1.2] font-semibold tracking-[-0.03em] text-balance text-slate-950 xl:text-[1.75rem]">
          Pick your APIs. Hand your coding agent the skills to use them.
        </p>
        <ul className="mt-6 space-y-3">
          {HIGHLIGHTS.map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-700">
                <Check aria-hidden="true" className="size-3" />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
