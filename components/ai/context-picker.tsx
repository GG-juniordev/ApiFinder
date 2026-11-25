"use client"

import { Menu } from "@base-ui/react/menu"
import { Check, ChevronDown, Code2, Package, Wallet } from "lucide-react"

import {
  AI_LANGUAGES,
  BUDGET_OPTIONS,
  packageManagersFor,
  withPackageManager,
  type Budget,
  type ChatContext,
} from "@/lib/ai/context"
import type { Language } from "@/lib/apis/constants"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

const ANY = "__any__"

const itemClasses =
  "flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-1.5 text-sm outline-none select-none data-highlighted:bg-muted"

type Option = { value: string; label: string; hint?: string; description?: string }

function Selector({
  icon: SelectorIcon,
  label,
  current,
  placeholder,
  options,
  anyLabel,
  onChange,
  disabled,
}: {
  icon: typeof Code2
  label: string
  current: string | null
  placeholder: string
  options: Option[]
  /** Label for clearing the choice; omit to make a choice required. */
  anyLabel?: string
  onChange: (value: string | null) => void
  disabled?: boolean
}) {
  const selected = options.find((o) => o.value === current)
  return (
    <Menu.Root>
      <Menu.Trigger
        disabled={disabled}
        aria-label={`${label}: ${selected?.label ?? placeholder}`}
        className={cn(
          "inline-flex h-8 max-w-44 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50 data-popup-open:bg-muted",
          selected
            ? "bg-sky-500/10 text-sky-700 hover:bg-sky-500/15 dark:text-sky-300"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <SelectorIcon aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="truncate">{selected?.label ?? placeholder}</span>
        <ChevronDown aria-hidden="true" className="size-3 shrink-0 opacity-70" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="top" align="start" sideOffset={6} className="z-60">
          <Menu.Popup
            className={cn(
              marketingFonts,
              "w-64 origin-(--transform-origin) rounded-xl border bg-popover p-1 font-text text-popover-foreground shadow-[0_16px_40px_-12px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            )}
          >
            <Menu.RadioGroup
              value={current ?? ANY}
              onValueChange={(value: string) => onChange(value === ANY ? null : value)}
            >
              <Menu.GroupLabel className="px-2 pt-1.5 pb-1 font-display text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {label}
              </Menu.GroupLabel>
              {options.map((option) => (
                <Menu.RadioItem key={option.value} value={option.value} className={itemClasses}>
                  <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                    <Menu.RadioItemIndicator>
                      <Check aria-hidden="true" className="size-4 text-sky-500" />
                    </Menu.RadioItemIndicator>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span>{option.label}</span>
                      {option.hint && (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {option.hint}
                        </span>
                      )}
                    </span>
                    {option.description && (
                      <span className="block text-xs text-muted-foreground">
                        {option.description}
                      </span>
                    )}
                  </span>
                </Menu.RadioItem>
              ))}
              {anyLabel && (
                <>
                  <Menu.Separator className="my-1 h-px bg-border" />
                  <Menu.RadioItem value={ANY} className={cn(itemClasses, "text-muted-foreground")}>
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                      <Menu.RadioItemIndicator>
                        <Check aria-hidden="true" className="size-4 text-sky-500" />
                      </Menu.RadioItemIndicator>
                    </span>
                    {anyLabel}
                  </Menu.RadioItem>
                </>
              )}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

const BUDGET_MENU: Option[] = BUDGET_OPTIONS.map((b) => ({
  value: b.value,
  label: b.label,
  hint: b.range,
  description: b.description,
}))

/**
 * Compact language / package manager / budget selectors for the composer
 * toolbar. The package manager selector appears once a language is chosen.
 */
export function ContextSelectors({
  value,
  onChange,
  disabled,
}: {
  value: ChatContext
  onChange: (next: ChatContext) => void
  disabled?: boolean
}) {
  // A language from ?lang= that has no quick option still shows as selected.
  const languageOptions: Option[] =
    value.language && !AI_LANGUAGES.some((l) => l.value === value.language)
      ? [...AI_LANGUAGES, { value: value.language, label: value.language }]
      : AI_LANGUAGES
  const managers = packageManagersFor(value.language)

  return (
    <div className="scrollbar-none flex min-w-0 items-center gap-1 overflow-x-auto">
      <Selector
        icon={Code2}
        label="Language / stack"
        placeholder="Any language"
        current={value.language}
        options={languageOptions}
        anyLabel="Let the AI ask"
        disabled={disabled}
        onChange={(language) =>
          onChange(
            withPackageManager({
              ...value,
              language: language as Language | null,
              packageManager: null,
            })
          )
        }
      />
      {managers.length > 0 && (
        <Selector
          icon={Package}
          label="Package manager"
          placeholder={managers[0].label}
          current={value.packageManager ?? managers[0].id}
          options={managers.map((pm) => ({ value: pm.id, label: pm.label }))}
          disabled={disabled}
          onChange={(packageManager) => onChange({ ...value, packageManager })}
        />
      )}
      <Selector
        icon={Wallet}
        label="Budget"
        placeholder="Any budget"
        current={value.budget}
        options={BUDGET_MENU}
        anyLabel="Let the AI ask"
        disabled={disabled}
        onChange={(budget) => onChange({ ...value, budget: budget as Budget | null })}
      />
    </div>
  )
}
