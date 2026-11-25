import type { Language } from "@/lib/apis/constants"

/**
 * Project context for the AI Workspace: language, package manager and
 * budget. Client-safe; shared by the UI, the chat route and the prompts.
 */

// -----------------------------------------------------------------------------
// Languages offered in the workspace pickers
// -----------------------------------------------------------------------------

export const AI_LANGUAGES: { value: Language; label: string }[] = [
  { value: "Python", label: "Python" },
  { value: "TypeScript", label: "JS / TS" },
  { value: "Java", label: "Java" },
  { value: "Go", label: "Go" },
  { value: "Rust", label: "Rust" },
  { value: "C++", label: "C++" },
  { value: "PHP", label: "PHP" },
]

export function languageLabel(value: string | null | undefined) {
  if (!value) return null
  return AI_LANGUAGES.find((l) => l.value === value)?.label ?? value
}

// -----------------------------------------------------------------------------
// Package managers per language
// -----------------------------------------------------------------------------

export type PackageManager = {
  id: string
  label: string
  /** Matching `ApiInstall.manager` prefix in the catalog, if any. */
  catalog: string | null
}

export const PACKAGE_MANAGERS: Partial<Record<Language, PackageManager[]>> = {
  TypeScript: [
    { id: "npm", label: "npm", catalog: "npm" },
    { id: "pnpm", label: "pnpm", catalog: "pnpm" },
    { id: "yarn", label: "yarn", catalog: "Yarn" },
    { id: "bun", label: "bun", catalog: "Bun" },
  ],
  Python: [
    { id: "pip", label: "pip", catalog: "pip" },
    { id: "uv", label: "uv", catalog: "uv" },
    { id: "poetry", label: "poetry", catalog: "Poetry" },
  ],
  Java: [
    { id: "maven", label: "Maven", catalog: "Maven" },
    { id: "gradle", label: "Gradle", catalog: "Gradle (Kotlin)" },
  ],
  Kotlin: [
    { id: "gradle", label: "Gradle", catalog: "Gradle (Kotlin)" },
    { id: "maven", label: "Maven", catalog: null },
  ],
  PHP: [{ id: "composer", label: "Composer", catalog: "Composer" }],
  Go: [{ id: "go", label: "go get", catalog: "Go modules" }],
  Rust: [{ id: "cargo", label: "cargo", catalog: "Cargo" }],
  "C++": [
    { id: "vcpkg", label: "vcpkg", catalog: "vcpkg" },
    { id: "cmake", label: "CMake", catalog: null },
  ],
  "C#": [{ id: "dotnet", label: "dotnet (NuGet)", catalog: ".NET CLI" }],
  Ruby: [
    { id: "bundler", label: "Bundler", catalog: "Bundler" },
    { id: "gem", label: "gem", catalog: "RubyGems" },
  ],
  Swift: [{ id: "spm", label: "SwiftPM", catalog: "SwiftPM" }],
}

export function packageManagersFor(language: string | null | undefined) {
  return language ? (PACKAGE_MANAGERS[language as Language] ?? []) : []
}

export function packageManagerInfo(
  language: string | null | undefined,
  id: string | null | undefined
) {
  return packageManagersFor(language).find((pm) => pm.id === id) ?? null
}

// -----------------------------------------------------------------------------
// Budgets
// -----------------------------------------------------------------------------

export const BUDGETS = ["free", "indie", "startup", "growth", "enterprise"] as const
export type Budget = (typeof BUDGETS)[number]

export const BUDGET_OPTIONS: {
  value: Budget
  label: string
  range: string
  description: string
}[] = [
  { value: "free", label: "Strictly Free", range: "$0", description: "Free tiers and open source only" },
  { value: "indie", label: "Indie", range: "$1–25/mo", description: "Side projects on a low budget" },
  { value: "startup", label: "Startup", range: "$25–100/mo", description: "Freemium, pay as you grow" },
  { value: "growth", label: "Growth", range: "$100–500/mo", description: "Paid plans with headroom" },
  { value: "enterprise", label: "Enterprise", range: "Custom", description: "SLAs, compliance and scale" },
]

export function budgetLabel(value: Budget | null | undefined, withRange = false) {
  const option = BUDGET_OPTIONS.find((b) => b.value === value)
  if (!option) return null
  return withRange ? `${option.label} (${option.range})` : option.label
}

/** Budgets saved before the granular tiers existed. */
const LEGACY_BUDGETS: Record<string, Budget> = {
  Free: "free",
  Freemium: "startup",
  Paid: "growth",
}

export function normalizeBudget(value: unknown): Budget | null {
  if (typeof value !== "string") return null
  if ((BUDGETS as readonly string[]).includes(value)) return value as Budget
  return LEGACY_BUDGETS[value] ?? null
}

// -----------------------------------------------------------------------------
// The whole context
// -----------------------------------------------------------------------------

export type ChatContext = {
  language: Language | null
  budget: Budget | null
  /** Package manager id (see PACKAGE_MANAGERS); null = language default. */
  packageManager: string | null
}

export const EMPTY_CONTEXT: ChatContext = {
  language: null,
  budget: null,
  packageManager: null,
}

/**
 * Keep the package manager consistent with the language: drop one that
 * doesn't belong to it, and pick the language's default when none is set.
 */
export function withPackageManager(context: ChatContext): ChatContext {
  const options = packageManagersFor(context.language)
  if (!options.length) return { ...context, packageManager: null }
  const valid = options.some((pm) => pm.id === context.packageManager)
  return { ...context, packageManager: valid ? context.packageManager : options[0].id }
}

export function sameContext(a: ChatContext, b: ChatContext) {
  return (
    a.language === b.language &&
    a.budget === b.budget &&
    (a.packageManager ?? null) === (b.packageManager ?? null)
  )
}
