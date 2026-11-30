import type { Metadata } from "next"

import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import { requireUser } from "@/lib/auth/dal"

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: true },
}

/**
 * Reached from the recovery email (the link signs the user in first), or
 * from the account page to change a password.
 */
export default async function ResetPasswordPage() {
  const user = await requireUser("/reset-password")

  return (
    <>
      <header className="space-y-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Choose a new password
        </h1>
        <p className="text-sm text-muted-foreground">
          {user.email
            ? `Set a new password for ${user.email}.`
            : "Set a new password for your account."}
        </p>
      </header>

      <ResetPasswordForm />
    </>
  )
}
