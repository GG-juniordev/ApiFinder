import { packageFromCommand } from "@/lib/apis/install-commands"
import type { StackItem } from "@/lib/ai/types"

/**
 * Project Stack summaries (client-safe): merged install commands and an
 * estimated monthly cost.
 */

/** Installer prefix → merged form, e.g. three `npm install x` → one line. */
const MERGEABLE: { pattern: RegExp; prefix: string }[] = [
  { pattern: /^npm install \S+$/, prefix: "npm install" },
  { pattern: /^pnpm add \S+$/, prefix: "pnpm add" },
  { pattern: /^yarn add \S+$/, prefix: "yarn add" },
  { pattern: /^bun add \S+$/, prefix: "bun add" },
  { pattern: /^pip install \S+$/, prefix: "pip install" },
  { pattern: /^go get \S+$/, prefix: "go get" },
  { pattern: /^cargo add \S+$/, prefix: "cargo add" },
  { pattern: /^gem install \S+$/, prefix: "gem install" },
  { pattern: /^composer require \S+$/, prefix: "composer require" },
]

export type InstallGroup = { language: string; commands: string[] }

/** Install commands grouped by language, merging same-installer lines. */
export function combinedInstalls(items: StackItem[]): InstallGroup[] {
  const byLanguage = new Map<string, string[]>()
  for (const item of items) {
    const command = item.installCommand?.trim()
    if (!command) continue
    const language = item.installLanguage?.trim() || "Other"
    const list = byLanguage.get(language) ?? []
    if (!list.includes(command)) list.push(command)
    byLanguage.set(language, list)
  }

  return [...byLanguage.entries()].map(([language, commands]) => {
    const merged = new Map<string, string[]>()
    const rest: string[] = []
    for (const command of commands) {
      const installer = MERGEABLE.find((m) => m.pattern.test(command))
      const pkg = installer ? packageFromCommand(command) : null
      if (installer && pkg) {
        merged.set(installer.prefix, [...(merged.get(installer.prefix) ?? []), pkg])
      } else {
        rest.push(command)
      }
    }
    return {
      language,
      commands: [
        ...[...merged.entries()].map(([prefix, pkgs]) => `${prefix} ${pkgs.join(" ")}`),
        ...rest,
      ],
    }
  })
}

export function estimatedMonthlyCost(items: StackItem[]) {
  let total = 0
  let usageBased = 0
  for (const item of items) {
    if (item.estMonthlyCostUsd === null) usageBased += 1
    else total += item.estMonthlyCostUsd
  }
  return { total, usageBased }
}

export const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})
