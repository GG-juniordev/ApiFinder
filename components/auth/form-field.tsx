"use client"

import { useState, type ChangeEvent, type ComponentProps, type FocusEvent, type ReactNode } from "react"
import { AlertCircle, CheckCircle2, Eye, EyeOff, LoaderCircle } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { FieldValidator } from "@/lib/auth/validation"
import { cn } from "@/lib/utils"

type FormFieldProps = Omit<ComponentProps<"input">, "id" | "name"> & {
  name: string
  label: string
  /** Error from the server (after submit). */
  error?: string
  hint?: string
  /** Extra content on the label row, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode
  /** Inline check on blur (same rules as the server, lib/auth/validation). */
  validate?: FieldValidator
}

const inputClasses =
  "h-11 rounded-lg bg-background px-3 text-base shadow-[0_1px_2px_rgb(15_23_42/0.04)] transition-[border-color,box-shadow] md:text-sm focus-visible:border-sky-500 focus-visible:ring-sky-500/25"

/**
 * Inline validation: checks a filled-in field when it loses focus, then
 * re-checks as the user types until it's valid again. Empty fields aren't
 * flagged on blur (tabbing past isn't a mistake); the server reports them.
 */
function useInlineValidation(validate: FieldValidator | undefined, props: FormFieldProps) {
  const [clientError, setClientError] = useState<string>()
  return {
    clientError,
    onBlur(event: FocusEvent<HTMLInputElement>) {
      props.onBlur?.(event)
      const value = event.currentTarget.value
      if (validate && value) setClientError(validate(value))
    },
    onChange(event: ChangeEvent<HTMLInputElement>) {
      props.onChange?.(event)
      if (validate && clientError) setClientError(validate(event.currentTarget.value))
    },
  }
}

export function FormField(allProps: FormFieldProps) {
  const { name, label, error, hint, labelAction, validate, className, ...props } = allProps
  const inline = useInlineValidation(validate, allProps)
  const shown = inline.clientError ?? error
  const id = `field-${name}`
  const describedBy = shown ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <Input
        id={id}
        name={name}
        aria-invalid={shown ? true : undefined}
        aria-describedby={describedBy}
        className={cn(inputClasses, className)}
        {...props}
        onBlur={inline.onBlur}
        onChange={inline.onChange}
      />
      <FieldMessage id={id} error={shown} hint={hint} />
    </div>
  )
}

export function PasswordField(
  allProps: Omit<FormFieldProps, "type" | "name" | "label"> & {
    name?: string
    label?: string
  }
) {
  const {
    name = "password",
    label = "Password",
    error,
    hint,
    labelAction,
    validate,
    className,
    ...props
  } = allProps
  const [visible, setVisible] = useState(false)
  const inline = useInlineValidation(validate, { ...allProps, name, label })
  const shown = inline.clientError ?? error
  const id = `field-${name}`
  const describedBy = shown ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          aria-invalid={shown ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClasses, "pr-11", className)}
          {...props}
          onBlur={inline.onBlur}
          onChange={inline.onChange}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          {visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
        </button>
      </div>
      <FieldMessage id={id} error={shown} hint={hint} />
    </div>
  )
}

function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm text-destructive">
        <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
        {error}
      </p>
    )
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {hint}
      </p>
    )
  }
  return null
}

export function SubmitButton({
  pending,
  children,
  pendingLabel,
}: {
  pending: boolean
  children: ReactNode
  pendingLabel: string
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-sky-500 text-sm font-semibold text-slate-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_1px_2px_rgb(2_132_199/0.3)] transition-[background-color,translate] outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-70 motion-safe:active:translate-y-px"
    >
      {pending && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
      {pending ? pendingLabel : children}
    </button>
  )
}

/** Form-level error or success banner, announced to screen readers. */
export function FormAlert({ error, message }: { error?: string; message?: string }) {
  if (!error && !message) return null
  const Icon = error ? AlertCircle : CheckCircle2
  return (
    <p
      role={error ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm",
        error
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "border-sky-500/30 bg-sky-500/5 text-sky-800 dark:text-sky-300"
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{error ?? message}</span>
    </p>
  )
}
