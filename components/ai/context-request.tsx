"use client"

import { ArrowRight, Check, Code2, Package, SlidersHorizontal, Wallet } from "lucide-react"

import {
  AI_LANGUAGES,
  BUDGET_OPTIONS,
  budgetLabel,
  languageLabel,
  packageManagerInfo,
  packageManagersFor,
  withPackageManager,
  type ChatContext,
} from "@/lib/ai/context"
import type { ChatUIMessage } from "@/lib/ai/schemas"
import { cn } from "@/lib/utils"

type ContextPart = Extract<
  ChatUIMessage["parts"][number],
  { type: "tool-requestProjectContext" }
>

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card"

const sectionLabel =
  "mb-2 font-display text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"

/**
 * The AI's "which stack / budget?" question, answered in a few clicks. It
 * edits the chat's shared context (the composer selectors show the same
 * values), and submitting sends it back as the tool's output.
 */
export function ContextRequest({
  part,
  value,
  answerable,
  onChange,
  onSubmit,
}: {
  part: ContextPart
  /** The chat's current context. */
  value: ChatContext
  /** Only the latest pending question can be answered. */
  answerable: boolean
  onChange: (next: ChatContext) => void
  onSubmit: (toolCallId: string, answer: ChatContext) => void
}) {
  const asked = (part.input?.missing ?? []).filter(
    (field): field is "language" | "budget" => !!field
  )
  const fields = asked.length ? asked : (["language", "budget"] as const)
  const askLanguage = fields.includes("language")
  const askBudget = fields.includes("budget")
  const question = part.input?.question

  // Answered: a compact receipt.
  if (part.state === "output-available") {
    const out = part.output
    const pm = packageManagerInfo(out.language, out.packageManager)
    return (
      <div className="my-3 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-muted/30 px-3 py-2 text-sm">
        <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500/15">
          <Check aria-hidden="true" className="size-3.5 text-emerald-600 dark:text-emerald-400" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Code2 aria-hidden="true" className="size-3.5 text-muted-foreground" />
          {languageLabel(out.language) ?? "Any language"}
        </span>
        {pm && (
          <span className="inline-flex items-center gap-1.5">
            <Package aria-hidden="true" className="size-3.5 text-muted-foreground" />
            {pm.label}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Wallet aria-hidden="true" className="size-3.5 text-muted-foreground" />
          {budgetLabel(out.budget, true) ?? "Any budget"}
        </span>
      </div>
    )
  }

  // Still streaming, or superseded by a typed reply.
  if (part.state === "input-streaming" || !answerable) {
    return question ? (
      <p className="my-3 text-[15px] leading-relaxed text-foreground">{question}</p>
    ) : null
  }

  const managers = packageManagersFor(value.language)
  const currentPm = value.packageManager ?? managers[0]?.id ?? null
  const missingLanguage = askLanguage && !value.language
  const missingBudget = askBudget && !value.budget
  const complete = !missingLanguage && !missingBudget
  const summary = [
    askLanguage && languageLabel(value.language),
    askLanguage && packageManagerInfo(value.language, currentPm)?.label,
    askBudget && budgetLabel(value.budget),
  ]
    .filter(Boolean)
    .join(" · ")
  const step = (n: number) => (askLanguage && askBudget ? `${n}. ` : "")

  return (
    <div className="my-3 max-w-2xl overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.3)] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
      <div className="flex gap-3 px-4 pt-4 pb-3 sm:px-5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
          <SlidersHorizontal aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] leading-snug font-medium">
            {question ?? "Which stack and budget should I plan for?"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            I&apos;ll tailor every recommendation, install command and code sample to it.
          </p>
        </div>
      </div>

      <div className="space-y-4 px-4 pb-4 sm:px-5">
        {askLanguage && (
          <fieldset>
            <legend className={sectionLabel}>{step(1)}Language / stack</legend>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {AI_LANGUAGES.map((option) => {
                const selected = value.language === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      onChange(
                        withPackageManager({ ...value, language: option.value, packageManager: null })
                      )
                    }
                    className={cn(
                      "relative flex h-9 items-center justify-center rounded-lg border px-1 text-sm font-medium whitespace-nowrap transition-colors",
                      focusRing,
                      selected
                        ? "border-sky-500 bg-sky-500/10 text-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                    )}
                  >
                    {option.label}
                    {selected && (
                      <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-sky-500 text-zinc-950 motion-safe:animate-in motion-safe:zoom-in-50">
                        <Check aria-hidden="true" className="size-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Package manager: revealed once a language is picked. */}
            {managers.length > 0 && (
              <div
                key={value.language}
                className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-lg bg-muted/40 p-1.5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1"
              >
                <span className="flex items-center gap-1.5 px-1.5 text-xs text-muted-foreground">
                  <Package aria-hidden="true" className="size-3.5" />
                  Package manager
                </span>
                {managers.map((pm) => {
                  const selected = currentPm === pm.id
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onChange({ ...value, packageManager: pm.id })}
                      className={cn(
                        "inline-flex h-7 items-center gap-1 rounded-md px-2.5 font-display text-xs font-medium transition-colors",
                        focusRing,
                        selected
                          ? "bg-background text-foreground shadow-sm ring-1 ring-sky-500/60"
                          : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                      )}
                    >
                      {selected && <Check aria-hidden="true" className="size-3 text-sky-500" />}
                      {pm.label}
                    </button>
                  )
                })}
              </div>
            )}
          </fieldset>
        )}

        {askBudget && (
          <fieldset>
            <legend className={sectionLabel}>{step(2)}Budget</legend>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {BUDGET_OPTIONS.map((option, index) => {
                const selected = value.budget === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChange({ ...value, budget: option.value })}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                      focusRing,
                      // Five tiers: the last one spans the row.
                      index === BUDGET_OPTIONS.length - 1 && "sm:col-span-2",
                      selected
                        ? "border-sky-500 bg-sky-500/10"
                        : "border-border bg-background hover:border-foreground/25"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                        selected ? "border-sky-500" : "border-muted-foreground/40"
                      )}
                    >
                      {selected && <span className="size-1.5 rounded-full bg-sky-500" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-medium">{option.label}</span>
                        <span className="font-display text-xs text-muted-foreground tabular-nums">
                          {option.range}
                        </span>
                      </span>
                      <span className="block text-xs leading-snug text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            {value.budget === "free" && (
              <p className="mt-2 text-xs text-muted-foreground">
                For each requirement you&apos;ll get two fully free options and one best-value
                upgrade.
              </p>
            )}
          </fieldset>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <button
          type="button"
          onClick={() => onSubmit(part.toolCallId, withPackageManager(value))}
          className={cn(
            "h-8 rounded-lg px-2 text-xs font-medium text-muted-foreground hover:text-foreground",
            focusRing
          )}
        >
          Skip, recommend anyway
        </button>
        <button
          type="button"
          disabled={!complete}
          onClick={() => onSubmit(part.toolCallId, withPackageManager(value))}
          className={cn(
            "inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors",
            focusRing,
            complete
              ? "bg-sky-500 text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] hover:bg-sky-400 motion-safe:active:translate-y-px"
              : "cursor-not-allowed bg-muted text-muted-foreground"
          )}
        >
          {complete ? (
            <>
              Get recommendations
              {summary && (
                <span className="hidden rounded-md bg-zinc-950/10 px-1.5 py-0.5 text-xs font-medium sm:inline">
                  {summary}
                </span>
              )}
              <ArrowRight aria-hidden="true" className="size-4" />
            </>
          ) : missingLanguage && missingBudget ? (
            "Choose a language and budget"
          ) : missingLanguage ? (
            "Choose a language"
          ) : (
            "Choose a budget"
          )}
        </button>
      </div>
    </div>
  )
}
