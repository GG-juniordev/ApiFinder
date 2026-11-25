"use client"

import {
  ArrowUpRight,
  BrainCircuit,
  CreditCard,
  Database,
  Gamepad2,
  MapPinned,
  MessageSquare,
  type LucideIcon,
} from "lucide-react"

import { ApiLogo } from "@/components/app/api-logo"
import Icon from "@/components/ui/Icon"
import type { SeedApi } from "@/lib/ai/types"

type Template = { icon?: LucideIcon; title: string; prompt: string }

const TEMPLATES: Template[] = [
  {
    icon: CreditCard,
    title: "SaaS starter",
    prompt: "Build a SaaS with auth, payments & AI features",
  },
  {
    icon: Database,
    title: "Data pipeline",
    prompt: "Python data pipeline with live sports & finance APIs",
  },
  {
    icon: MapPinned,
    title: "Travel app",
    prompt: "A travel app with flight tracking, maps and payments",
  },
  {
    icon: MessageSquare,
    title: "Notifications",
    prompt: "Add email, SMS and push notifications to my app",
  },
  {
    icon: BrainCircuit,
    title: "AI assistant",
    prompt: "An AI support assistant with search over my docs",
  },
  {
    icon: Gamepad2,
    title: "Gaming companion",
    prompt: "A game stats companion app with player data and leaderboards",
  },
]

function seedTemplates(api: SeedApi, language: string | null): Template[] {
  const lang = language ?? "my stack"
  return [
    { title: "Integrate", prompt: `Walk me through integrating ${api.name} in ${lang}, from setup to the first call.` },
    { title: "Auth & errors", prompt: `How do authentication, rate limits and error handling work with ${api.name}?` },
    { title: "Alternatives", prompt: `Compare ${api.name} with its best alternatives across free, freemium and paid tiers.` },
    { title: "Production", prompt: `What should I watch out for when taking ${api.name} to production?` },
  ]
}

/**
 * Welcome screen for a new chat: generic project templates, or prompts
 * tailored to the API the user came from (/ai?api=slug).
 */
export function EmptyState({
  seedApi,
  language,
  onPick,
  composer,
}: {
  seedApi: SeedApi | null
  language: string | null
  onPick: (prompt: string) => void
  /** The message box, centred under the heading. */
  composer: React.ReactNode
}) {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-center px-4 py-10 text-center">
      {seedApi ? (
        <ApiLogo name={seedApi.name} logoUrl={seedApi.logoUrl} className="size-14" priority />
      ) : (
        <span className="flex size-14 items-center justify-center rounded-2xl border bg-card shadow-sm">
          <Icon eager className="size-8" />
        </span>
      )}
      <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        {seedApi ? `Build with ${seedApi.name}` : "What are you building?"}
      </h1>
      <p className="mt-2 max-w-xl text-sm text-pretty text-muted-foreground sm:text-base">
        {seedApi
          ? `${seedApi.tagline}. Ask for an integration walkthrough, code in your language, or alternatives.`
          : "Describe your project and get tiered API recommendations (free, best value and enterprise) from our catalog and the wider web, with install commands and starter code."}
      </p>

      <div className="mt-7 w-full text-left">{composer}</div>

      <p className="mt-8 mb-3 self-start font-display text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
        {seedApi ? "Suggested questions" : "Or start from a template"}
      </p>
      <div className="grid w-full gap-2.5 text-left sm:grid-cols-2">
        {(seedApi ? seedTemplates(seedApi, language) : TEMPLATES).map((template) => {
          const TemplateIcon = template.icon
          return (
            <button
              key={template.prompt}
              type="button"
              onClick={() => onPick(template.prompt)}
              className="group flex items-start gap-3 rounded-xl border bg-card p-3.5 text-left transition-colors outline-none hover:border-sky-500/40 hover:bg-sky-500/3 focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {TemplateIcon && (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
                  <TemplateIcon aria-hidden="true" className="size-4" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {template.title}
                </span>
                <span className="mt-0.5 block text-sm text-foreground">{template.prompt}</span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
