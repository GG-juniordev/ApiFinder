"use client"

import { useActionState } from "react"

import { updatePassword, type AuthFormState } from "@/lib/auth/actions"
import {
  FormAlert,
  PasswordField,
  SubmitButton,
} from "@/components/auth/form-field"
import { useFocusFirstError } from "@/hooks/use-focus-first-error"
import { validateNewPassword } from "@/lib/auth/validation"

const initialState: AuthFormState = {}

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(
    updatePassword,
    initialState
  )
  const formRef = useFocusFirstError(state)

  return (
    <form ref={formRef} action={formAction} noValidate className="space-y-5">
      <FormAlert error={state.error} />

      <PasswordField
        label="New password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
        error={state.fieldErrors?.password}
        validate={validateNewPassword}
      />

      <PasswordField
        name="confirmPassword"
        label="Confirm new password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.confirmPassword}
      />

      <SubmitButton pending={pending} pendingLabel="Saving…">
        Update password
      </SubmitButton>
    </form>
  )
}
