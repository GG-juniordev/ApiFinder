import type { Metadata } from "next"
import Link from "next/link"

import { AuthDivider, OAuthButtons } from "@/components/auth/oauth-buttons"
import { SignupForm } from "@/components/auth/signup-form"
import { safeRedirectPath } from "@/lib/auth/routes"

export const metadata: Metadata = {
  title: "Sign up free",
  description:
    "Create a free API Finder account: browse curated APIs with direct key links, get AI stack recommendations and export Agent Skills for Cursor and Claude Code.",
  // Disallowed in robots.txt too: no value in search results.
  robots: { index: false, follow: true },
  alternates: { canonical: "/signup" },
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next: rawNext } = await searchParams
  // Destination after signup (e.g. checkout for a chosen paid plan).
  const next = rawNext ? safeRedirectPath(rawNext) : undefined

  return (
    <>
      <header className="space-y-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Create your API Finder account
        </h1>
        <p className="text-sm text-muted-foreground">
          Free forever tier. No credit card required.
        </p>
      </header>

      <div className="space-y-6">
        <OAuthButtons next={next} />
        <AuthDivider />
        <SignupForm next={next} />
      </div>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="rounded-sm font-medium text-sky-700 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          Log in
        </Link>
      </p>
    </>
  )
}
