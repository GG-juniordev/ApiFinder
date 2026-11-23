/**
 * One-shot "welcome" flag: set when a user signs in, read by /explore to show
 * the greeting banner once, then cleared by the banner itself.
 * Not httpOnly on purpose (the banner deletes it client-side); it carries no
 * sensitive data.
 */
export const WELCOME_COOKIE = "af_welcome"

export const WELCOME_COOKIE_OPTIONS = {
  path: "/",
  maxAge: 120,
  sameSite: "lax" as const,
  httpOnly: false,
}

/** "back" for returning users, "new" right after signing up. */
export type WelcomeKind = "back" | "new"
