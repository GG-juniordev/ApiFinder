"use client"

import { useActionState } from "react"
import { MailCheck } from "lucide-react"

import { requestPasswordReset, type AuthFormState } from "@/lib/auth/actions"
import {
  FormAlert,
  FormField,
  SubmitButton,
} from "@/components/auth/form-field"
import { useFocusFirstError } from "@/hooks/use-focus-first-error"
import { validateEmail } from "@/lib/auth/validation"

const initialState: AuthFormState = {}

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    initialState
  )
  const formRef = useFocusFirstError(state)

  if (state.message) {
    return (
      <div
        role="status"
        className="space-y-3 rounded-lg border border-sky-500/30 bg-sky-500/5 p-6 text-center"
      >
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400">
          <MailCheck aria-hidden="true" className="size-6" />
        </span>
        <p className="font-display text-lg font-semibold">Check your inbox</p>
        <p className="text-sm text-muted-foreground">{state.message}</p>
      </div>
    )
  }

  return (
    <form ref={formRef} action={formAction} noValidate className="space-y-5">
      <FormAlert error={state.error} />

      <FormField
        name="email"
        validate={validateEmail}
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />

      <SubmitButton pending={pending} pendingLabel="Sending link…">
        Send reset link
      </SubmitButton>
    </form>
  )
}
