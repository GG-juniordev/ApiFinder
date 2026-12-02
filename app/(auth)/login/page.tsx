import type { Metadata } from "next"
import Link from "next/link"

import { FormAlert } from "@/components/auth/form-field"
import { AuthDivider, OAuthButtons } from "@/components/auth/oauth-buttons"
import { LoginForm } from "@/components/auth/login-form"
import { safeRedirectPath } from "@/lib/auth/routes"

export const metadata: Metadata = {
  title: "Log in",
  description:
    "Log in to API Finder to save APIs, use the AI Solutions Architect and download Agent Skills for your stack.",
  // Disallowed in robots.txt too: no value in search results.
  robots: { index: false, follow: true },
  alternates: { canonical: "/login" },
}

const errorMessages: Record<string, string> = {
  oauth_failed:
    "We couldn't start sign-in with that provider. Please try again.",
  auth_callback_failed:
    "We couldn't complete sign-in. The link may have expired, or the request was cancelled. Please try again.",
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>
}) {
  const { error, next: rawNext } = await searchParams
  // Destination after sign-in (e.g. set by the proxy for protected pages).
  const next = rawNext ? safeRedirectPath(rawNext) : undefined
  const errorMessage = error ? errorMessages[error] : undefined

  return (
    <>
      <header className="space-y-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcome back
        </h1>
        <p className="text-sm text-muted-foreground">
          Log in to your stacks, saved APIs and the AI Architect.
        </p>
      </header>

      {errorMessage && <FormAlert error={errorMessage} />}

      <div className="space-y-6">
        <OAuthButtons next={next} />
        <AuthDivider />
        <LoginForm next={next} />
      </div>

      <p className="text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"}
          className="rounded-sm font-medium text-sky-700 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          Sign up free
        </Link>
      </p>
    </>
  )
}
