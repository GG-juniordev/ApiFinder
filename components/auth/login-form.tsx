"use client"

import { useActionState } from "react"
import Link from "next/link"

import { login, type AuthFormState } from "@/lib/auth/actions"
import {
  FormAlert,
  FormField,
  PasswordField,
  SubmitButton,
} from "@/components/auth/form-field"
import { useFocusFirstError } from "@/hooks/use-focus-first-error"
import { validateEmail } from "@/lib/auth/validation"

const initialState: AuthFormState = {}

/** `next`: where to go after signing in (validated again on the server). */
export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(login, initialState)
  const formRef = useFocusFirstError(state)

  return (
    <form ref={formRef} action={formAction} noValidate className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <FormAlert error={state.error} />

      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        validate={validateEmail}
      />

      <PasswordField
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
        labelAction={
          <Link
            href="/forgot-password"
            className="rounded-sm text-sm font-medium text-sky-700 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-400"
          >
            Forgot password?
          </Link>
        }
      />

      <SubmitButton pending={pending} pendingLabel="Logging in…">
        Log in
      </SubmitButton>
    </form>
  )
}
