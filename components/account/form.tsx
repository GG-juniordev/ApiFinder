"use client"

import { useId, type ReactNode } from "react"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Form building blocks for the account pages: section cards, labelled
 * fields with hint/error text, inputs, segmented controls and toggle chips.
 */

export const inputClasses =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground/70 focus-visible:border-sky-500/60 focus-visible:ring-3 focus-visible:ring-sky-500/15 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive/70 aria-invalid:ring-destructive/15 dark:bg-input/20"

export function FormSection({
  title,
  description,
  children,
  footer,
  className,
}: {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  className?: string
}) {
  return (
    <section className={cn("rounded-2xl border bg-card", className)}>
      <header className="border-b px-5 py-4 sm:px-6">
        <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </header>
      <div className="space-y-5 px-5 py-5 sm:px-6">{children}</div>
      {footer && (
        <footer className="flex flex-wrap items-center justify-end gap-3 rounded-b-2xl border-t bg-muted/30 px-5 py-3 sm:px-6">
          {footer}
        </footer>
      )}
    </section>
  )
}

/**
 * Label + control + hint/error. `children` receives the ids to wire up
 * `id`, `aria-describedby` and `aria-invalid`.
 */
export function Field({
  label,
  hint,
  error,
  optional,
  counter,
  children,
}: {
  label: string
  hint?: ReactNode
  error?: string
  optional?: boolean
  counter?: { value: number; max: number }
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode
}) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
          {optional && <span className="ml-1.5 text-xs font-normal text-muted-foreground">Optional</span>}
        </label>
        {counter && (
          <span
            className={cn(
              "text-xs tabular-nums",
              counter.value > counter.max ? "text-destructive" : "text-muted-foreground/70"
            )}
          >
            {counter.value}/{counter.max}
          </span>
        )}
      </div>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** Single-choice pill group (radiogroup semantics). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { value: T; label: ReactNode }[]
  value: T | null
  onChange: (value: T) => void
}) {
  const id = useId()
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium" id={id}>
        {label}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="inline-flex flex-wrap gap-1 rounded-lg border bg-muted/40 p-1"
      >
        {options.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={cn(
                "h-7 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                active
                  ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Multi-select toggle chip. */
export function ToggleChip({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
        selected
          ? "border-sky-500/60 bg-sky-500/10 text-foreground"
          : "border-border bg-background text-muted-foreground hover:border-foreground/25 hover:text-foreground"
      )}
    >
      {selected && <Check aria-hidden="true" className="size-3.5 text-sky-500" />}
      {children}
    </button>
  )
}

/** Primary button in the app's sky accent. */
export const primaryButton =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"

export const secondaryButton =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
