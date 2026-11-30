"use client"

import { useActionState, useState } from "react"
import Link from "next/link"
import { MailCheck } from "lucide-react"

import { signup, type AuthFormState } from "@/lib/auth/actions"
import {
  FormAlert,
  FormField,
  PasswordField,
  SubmitButton,
} from "@/components/auth/form-field"
import { useFocusFirstError } from "@/hooks/use-focus-first-error"
import { validateEmail, validateName, validateNewPassword } from "@/lib/auth/validation"

const initialState: AuthFormState = {}

export function SignupForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(signup, initialState)
  const formRef = useFocusFirstError(state)
  // The success screen belongs to one specific result; dismissing it shows
  // the form again, and a new successful submit shows a fresh success screen.
  const [dismissed, setDismissed] = useState<AuthFormState | null>(null)

  if (state.message && dismissed !== state) {
    return (
      <div
        role="status"
        className="space-y-4 rounded-lg border border-sky-500/30 bg-sky-500/5 p-6 text-center"
      >
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400">
          <MailCheck aria-hidden="true" className="size-6" />
        </span>
        <div className="space-y-1.5">
          <p className="font-display text-lg font-semibold">Check your inbox</p>
          <p className="text-sm text-muted-foreground">
            We sent a confirmation link to{" "}
            <span className="font-medium text-foreground">
              {state.values?.email}
            </span>
            . Open it to activate your account.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(state)}
          className="rounded-sm text-sm font-medium text-sky-600 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-400"
        >
          Use a different email
        </button>
      </div>
    )
  }

  return (
    <form ref={formRef} action={formAction} noValidate className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <FormAlert error={state.error} />

      <FormField
        name="name"
        label="Name"
        autoComplete="name"
        placeholder="Ada Lovelace"
        required
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
        validate={validateName}
      />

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
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
        error={state.fieldErrors?.password}
        validate={validateNewPassword}
      />

      <SubmitButton pending={pending} pendingLabel="Creating account…">
        Create account
      </SubmitButton>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        By creating an account, you agree to our{" "}
        <Link
          href="/terms"
          className="underline underline-offset-4 hover:text-foreground"
        >
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy"
          className="underline underline-offset-4 hover:text-foreground"
        >
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  )
}
