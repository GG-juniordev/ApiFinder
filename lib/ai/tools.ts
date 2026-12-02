import { tool } from "ai"

import {
  catalogInstallCommand,
  findCatalogEntry,
  packageManagerFromCommand,
  type CatalogEntry,
} from "@/lib/ai/catalog"
import type { Budget, ChatContext } from "@/lib/ai/context"
import type { modelConfig } from "@/lib/ai/models"
import {
  recommendApisInputSchema,
  requestContextInputSchema,
  requestContextOutputSchema,
  type EnrichedOption,
  type RecommendApisOutput,
  type RecommendationOption,
} from "@/lib/ai/schemas"

/**
 * Tools for the AI Workspace. Their definitions (names, descriptions,
 * schemas, key order) never vary per request: they are part of the cached
 * prompt prefix. Per-request context only affects what `execute` does.
 *
 * - recommendApis (server): validates each option against the catalog,
 *   enriches catalog hits (logo, docs, install command for the chosen
 *   package manager), labels the cards and enforces the Strictly Free rule.
 * - requestProjectContext (client): rendered as stack/budget pickers; the
 *   browser supplies the output.
 * - web_search (Anthropic server tool): live lookups for external APIs.
 */

/** Card headings: "Free Option 1/2" + "Best Value" on a $0 budget. */
function labelOptions(options: RecommendationOption[], budget: Budget | null) {
  let freeCount = 0
  return options.map((option) => {
    if (budget === "free") {
      return option.tier === "free" ? `Free Option ${++freeCount}` : "Best Value"
    }
    if (option.tier === "free") return "Free Option"
    if (option.tier === "freemium") return "Best Value"
    return budget === "enterprise" || budget === "growth" ? "Enterprise" : "Premium"
  })
}

function checkStrictlyFree(options: RecommendationOption[]) {
  const free = options.filter((o) => o.tier === "free").length
  const other = options.length - free
  if (free !== 2 || other !== 1) {
    throw new Error(
      `Rejected: the developer chose a Strictly Free ($0) budget, so each requirement needs exactly 3 options: 2 with tier "free" and 1 best-value option with tier "freemium" or "paid". You sent ${free} free and ${other} other. Call recommendApis again for this requirement with a corrected set.`
    )
  }
}

const contextToolDefinition = {
  description:
    "Ask the developer for their programming language and/or budget before recommending APIs. The interface shows one-click choices (including the package manager) and returns the selection.",
  inputSchema: requestContextInputSchema,
  outputSchema: requestContextOutputSchema,
}

export function buildTools(
  catalog: CatalogEntry[],
  webSearch: ReturnType<typeof modelConfig>["webSearch"],
  context: ChatContext
) {
  return {
    recommendApis: tool({
      description:
        "Show the developer API options for one functional requirement of their project, following the budget rules. Rendered as interactive API cards. Call once per requirement.",
      inputSchema: recommendApisInputSchema,
      execute: async (input): Promise<RecommendApisOutput> => {
        if (context.budget === "free") checkStrictlyFree(input.options)
        const labels = labelOptions(input.options, context.budget)

        return {
          requirement: input.requirement,
          options: input.options.map((option, index): EnrichedOption => {
            const label = labels[index]
            const entry = findCatalogEntry(catalog, option.catalogSlug, option.name)
            if (!entry) {
              return {
                ...option,
                catalogSlug: null,
                source: "web",
                apiId: null,
                slug: null,
                logoUrl: null,
                catalogPricing: null,
                label,
              }
            }
            // The picked package manager wins; with none picked, follow the
            // one the model used (e.g. pnpm named in chat) instead of
            // falling back to the catalog default (npm).
            const manager =
              context.packageManager ??
              packageManagerFromCommand(option.install.language, option.install.command)
            const command = catalogInstallCommand(entry, option.install.language, manager)
            return {
              ...option,
              name: entry.name,
              catalogSlug: entry.slug,
              docsUrl: entry.docsUrl,
              install: command ? { ...option.install, command } : option.install,
              source: "catalog",
              apiId: entry.id,
              slug: entry.slug,
              logoUrl: entry.logoUrl,
              catalogPricing: entry.pricing,
              label,
            }
          }),
        }
      },
    }),
    // Already chosen in the interface: answer right away on the server so the
    // developer isn't asked again. Only `execute` differs; the definition sent
    // to the model is identical, which keeps the prompt cache.
    requestProjectContext:
      context.language && context.budget
        ? tool({ ...contextToolDefinition, execute: async () => context })
        : tool(contextToolDefinition),
    web_search: webSearch,
  }
}
