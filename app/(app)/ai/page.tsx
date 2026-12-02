import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AiWorkspace, type ActiveChat } from "@/components/ai/ai-workspace"
import { getCatalog } from "@/lib/ai/catalog"
import { MODEL_BY_PLAN } from "@/lib/ai/models"
import { normalizeBudget, withPackageManager } from "@/lib/ai/context"
import { getUsage, getUserPlan } from "@/lib/ai/plan"
import {
  getChatMessages,
  getChatSessions,
  getSessionRow,
  getStack,
  isUuid,
} from "@/lib/ai/queries"
import type { ChatContext } from "@/lib/ai/schemas"
import type { SeedApi } from "@/lib/ai/types"
import { LANGUAGES, type Language } from "@/lib/apis/constants"
import { getApiBySlug } from "@/lib/apis/queries"
import { getProfile, withProfile } from "@/lib/account/queries"
import { requireUser } from "@/lib/auth/dal"
import { getMembership, isProjectShared } from "@/lib/team/queries"

export const metadata: Metadata = {
  title: "AI Workspace",
  description:
    "Plan your project's API stack with an AI Solutions Architect: tiered recommendations, install commands and starter code.",
}

function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value : null
}

/**
 * /ai — project chats with the API Finder Solutions Architect.
 *
 *   ?chat=<uuid>          open a saved chat
 *   ?api=<slug>&lang=<L>  start a chat about one API (from "Ask AI" buttons)
 *   ?budget=<Budget>      preselect a budget (free, indie, startup, growth, enterprise)
 *   ?pm=<id>              preselect a package manager (npm, pnpm, uv…)
 *   ?prompt=<text>        pre-fill the message box of a new chat (e.g. the
 *                         "Compare with AI" link); the user still sends it
 */
export default async function AiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const chatParam = param(params.chat)
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([k, v]) =>
      typeof v === "string" ? [[k, v]] : []
    )
  ).toString()
  const [authUser, profile] = await Promise.all([
    requireUser(query ? `/ai?${query}` : "/ai"),
    getProfile(),
  ])
  const user = withProfile(authUser, profile)

  const chatId = chatParam && isUuid(chatParam) ? chatParam : null
  const plan = await getUserPlan()

  const [
    rawSessions,
    catalog,
    usage,
    session,
    messages,
    stack,
    membership,
    shared,
  ] = await Promise.all([
    getChatSessions(),
    getCatalog(),
    getUsage(plan),
    chatId ? getSessionRow(chatId) : null,
    chatId ? getChatMessages(chatId) : [],
    chatId ? getStack(chatId) : [],
    getMembership(),
    chatId ? isProjectShared(chatId) : false,
  ])

  // Unknown, deleted or someone else's chat: start fresh.
  if (chatParam && !session) redirect("/ai")

  // Sidebar icons for chats started from an API page.
  const bySlug = new Map(catalog.map((api) => [api.slug, api]))
  const sessions = rawSessions.map((s) => {
    const api = s.seedApiSlug ? bySlug.get(s.seedApiSlug) : undefined
    return api ? { ...s, seedApi: { name: api.name, logoUrl: api.logoUrl } } : s
  })

  const seedSlug = session ? session.seedApiSlug : param(params.api)
  const seedDetails = seedSlug ? await getApiBySlug(seedSlug) : null
  const seedApi: SeedApi | null = seedDetails
    ? {
        slug: seedDetails.slug,
        name: seedDetails.name,
        tagline: seedDetails.tagline,
        logoUrl: seedDetails.logoUrl,
        pricing: seedDetails.pricing,
        languages: seedDetails.languages,
      }
    : null

  const lang = param(params.lang)
  // URL params (from "Ask AI" links) win; otherwise the Settings defaults.
  const langParam = LANGUAGES.includes(lang as Language)
    ? (lang as Language)
    : null
  const initialContext: ChatContext = withPackageManager({
    language: langParam ?? profile.defaultLanguage,
    budget: normalizeBudget(param(params.budget)) ?? profile.defaultBudget,
    packageManager:
      param(params.pm) ?? (langParam ? null : profile.defaultPackageManager),
  })

  let activeChat: ActiveChat | null = null
  if (session) {
    // The seed snapshot is server-only context; don't ship it to the browser.
    const { seedContext, ...clientSession } = session
    void seedContext
    activeChat = {
      session: clientSession,
      messages,
      stack,
      sharedWithTeam: shared,
    }
  }

  // Pre-filled message for a new chat, never sent automatically (each
  // message counts against the daily allowance). Capped and trimmed.
  const prompt = param(params.prompt)?.replace(/\s+/g, " ").trim().slice(0, 600)

  return (
    <AiWorkspace
      user={user}
      sessions={sessions}
      activeChat={activeChat}
      seedApi={seedApi}
      initialPrompt={!activeChat && prompt ? prompt : null}
      initialContext={initialContext}
      planInfo={{
        plan,
        modelLabel: MODEL_BY_PLAN[plan].label,
        usage,
        team: membership ? { name: membership.teamName } : null,
      }}
    />
  )
}
