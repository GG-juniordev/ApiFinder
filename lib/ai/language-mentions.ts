import { AI_LANGUAGES, packageManagersFor } from "@/lib/ai/context"
import type { Language } from "@/lib/apis/constants"

/**
 * Which programming languages a chat message names, so the workspace can
 * notice "build it in Python" while the project is set to TypeScript and ask
 * before sending. Client-safe, no model call.
 *
 * Patterns are deliberately conservative: "go" alone is an English word, so
 * Go only counts as "golang" or "in/with/using Go". Frameworks and package
 * managers that imply a language count too.
 */
const LANGUAGE_PATTERNS: { language: Language; pattern: RegExp }[] = [
  {
    language: "Python",
    pattern: /\b(python3?|django|flask|fastapi|pip|poetry|pypi)\b/i,
  },
  {
    language: "TypeScript",
    pattern:
      /\b(typescript|javascript|node(\.js|js)?|next\.?js|deno|npm|pnpm|yarn)\b|\b(ts|js)\b(?!\s*file)/i,
  },
  { language: "Java", pattern: /\b(java|spring boot|maven|gradle)\b/i },
  {
    language: "Go",
    pattern:
      // "or go" only at the end of a phrase ("Python or Go?"), not "or go for…".
      /\bgolang\b|\b(in|using|written in|vs\.?|versus)\s+go\b|\bor\s+go\b(?=\s*[?.,!;)]|\s*$)|\bgo\s+(sdk|module|modules|backend|service|server|code|client|app)\b/i,
  },
  { language: "Rust", pattern: /\b(rust|cargo)\b/i },
  { language: "C++", pattern: /c\+\+|\bcpp\b/i },
  { language: "PHP", pattern: /\b(php|laravel|composer)\b/i },
]

/** Languages named in the text, in workspace-picker order (no duplicates). */
export function languagesMentioned(text: string): Language[] {
  const found = new Set(
    LANGUAGE_PATTERNS.filter(({ pattern }) => pattern.test(text)).map(
      (p) => p.language
    )
  )
  return AI_LANGUAGES.map((l) => l.value).filter((language) =>
    found.has(language)
  )
}

/** A package manager for `language` named in the text ("…with pnpm"), if any. */
export function packageManagerMentioned(
  text: string,
  language: Language
): string | null {
  return (
    packageManagersFor(language).find((pm) =>
      new RegExp(
        `\\b${pm.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
        "i"
      ).test(text)
    )?.id ?? null
  )
}
