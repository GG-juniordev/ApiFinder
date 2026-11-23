import type { Metadata } from "next"
import Link from "next/link"

import { AuthDivider, OAuthButtons } from "@/components/auth/oauth-buttons"
import { SignupForm } from "@/components/auth/signup-form"

export const metadata: Metadata = {
  title: "Sign up — API Finder",
}

export default function SignUpPage() {
  return (
    <>
      <header className="space-y-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Create your account
        </h1>
        <p className="text-sm text-muted-foreground">
          Start free. Discover APIs and generate integration code in any
          language.
        </p>
      </header>

      <div className="space-y-6">
        <OAuthButtons />
        <AuthDivider />
        <SignupForm />
      </div>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-sky-600 underline-offset-4 hover:underline dark:text-sky-400"
        >
          Log in
        </Link>
      </p>
    </>
  )
}
