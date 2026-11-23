"use client"

import { useState, type ComponentProps, type ReactNode } from "react"
import { Eye, EyeOff, LoaderCircle } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type FormFieldProps = Omit<ComponentProps<"input">, "id" | "name"> & {
  name: string
  label: string
  error?: string
  hint?: string
  /** Extra content on the label row, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode
}

const inputClasses =
  "h-11 rounded-md px-3 text-base md:text-sm focus-visible:border-sky-500 focus-visible:ring-sky-500/30"

export function FormField({
  name,
  label,
  error,
  hint,
  labelAction,
  className,
  ...props
}: FormFieldProps) {
  const id = `field-${name}`
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <Input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(inputClasses, className)}
        {...props}
      />
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  )
}

export function PasswordField({
  name = "password",
  label = "Password",
  error,
  hint,
  labelAction,
  className,
  ...props
}: Omit<FormFieldProps, "type" | "name" | "label"> & {
  name?: string
  label?: string
}) {
  const [visible, setVisible] = useState(false)
  const id = `field-${name}`
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined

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
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClasses, "pr-11", className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  )
}

function FieldMessage({
  id,
  error,
  hint,
}: {
  id: string
  error?: string
  hint?: string
}) {
  if (error) {
    return (
      <p id={`${id}-error`} className="text-sm text-destructive">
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
      className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-sky-500 text-sm font-semibold text-zinc-950 transition-colors outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending && (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
      )}
      {pending ? pendingLabel : children}
    </button>
  )
}

/** Form-level error or success banner, announced to screen readers. */
export function FormAlert({
  error,
  message,
}: {
  error?: string
  message?: string
}) {
  if (!error && !message) return null
  return (
    <p
      role={error ? "alert" : "status"}
      className={cn(
        "rounded-md border px-3 py-2.5 text-sm",
        error
          ? "border-destructive/40 bg-destructive/10 text-destructive"
          : "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
      )}
    >
      {error ?? message}
    </p>
  )
}
