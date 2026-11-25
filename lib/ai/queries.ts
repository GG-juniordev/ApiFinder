import { cookies } from "next/headers"

import { normalizeBudget } from "@/lib/ai/context"
import type { ChatUIMessage } from "@/lib/ai/schemas"
import type {
  ChatSession,
  ChatSessionSummary,
  StackItem,
} from "@/lib/ai/types"
import { createClient } from "@/lib/supabase/server"

/**
 * Reads for the AI Workspace. All through the user's Supabase client, so RLS
 * limits every query to the signed-in user's own rows.
 */

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value)
}

type SessionRow = {
  id: string
  title: string
  pinned: boolean
  seed_api_slug: string | null
  seed_context?: string | null
  language: ChatSession["language"]
  budget: string | null
  package_manager?: string | null
  agent_prompt?: string | null
  agent_prompt_at?: string | null
  created_at: string
  updated_at: string
}

const BASE_SESSION_COLUMNS =
  "id, title, pinned, seed_api_slug, seed_context, language, budget, created_at, updated_at"
const SESSION_COLUMNS = `${BASE_SESSION_COLUMNS}, package_manager, agent_prompt, agent_prompt_at`

function toSession(row: SessionRow): ChatSession {
  return {
    id: row.id,
    title: row.title,
    pinned: row.pinned,
    seedApiSlug: row.seed_api_slug,
    language: row.language,
    budget: normalizeBudget(row.budget),
    packageManager: row.package_manager ?? null,
    agentPrompt: row.agent_prompt ?? null,
    agentPromptAt: row.agent_prompt_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

/** Sidebar list: pinned first, then most recently active. */
export async function getChatSessions(): Promise<ChatSessionSummary[]> {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase
    .from("chat_sessions")
    .select("id, title, pinned, seed_api_slug, created_at, updated_at")
    .order("pinned", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(300)
  if (error || !data) return []
  return (data as unknown as SessionRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    pinned: row.pinned,
    seedApiSlug: row.seed_api_slug,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }))
}

/** A session row including its frozen seed context (server use only). */
export async function getSessionRow(id: string) {
  if (!isUuid(id)) return null
  const supabase = createClient(await cookies())
  const fetchRow = (columns: string) =>
    supabase.from("chat_sessions").select(columns).eq("id", id).maybeSingle()
  let { data, error } = await fetchRow(SESSION_COLUMNS)
  // 42703: migration 20261124000400 not applied yet (no package_manager…).
  if (error?.code === "42703") ({ data, error } = await fetchRow(BASE_SESSION_COLUMNS))
  if (!data) return null
  const row = data as unknown as SessionRow
  return { ...toSession(row), seedContext: row.seed_context ?? null }
}

type MessageRow = {
  id: string
  role: ChatUIMessage["role"]
  parts: ChatUIMessage["parts"]
  metadata: ChatUIMessage["metadata"] | null
}

export async function getChatMessages(
  sessionId: string
): Promise<ChatUIMessage[]> {
  if (!isUuid(sessionId)) return []
  const supabase = createClient(await cookies())
  const { data, error } = await supabase
    .from("chat_messages")
    .select("id, role, parts, metadata")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
  if (error || !data) return []
  return (data as unknown as MessageRow[]).map((row) => ({
    id: row.id,
    role: row.role,
    parts: row.parts,
    ...(row.metadata ? { metadata: row.metadata } : {}),
  }))
}

type StackRow = {
  id: string
  source: StackItem["source"]
  api_id: string | null
  slug: string | null
  name: string
  docs_url: string
  domain: string | null
  logo_url: string | null
  tier: StackItem["tier"]
  est_monthly_cost_usd: number | string | null
  pricing_note: string | null
  install_language: string | null
  install_command: string | null
  created_at: string
}

export const STACK_COLUMNS =
  "id, source, api_id, slug, name, docs_url, domain, logo_url, tier, est_monthly_cost_usd, pricing_note, install_language, install_command, created_at"

export function toStackItem(row: StackRow): StackItem {
  return {
    id: row.id,
    source: row.source,
    apiId: row.api_id,
    slug: row.slug,
    name: row.name,
    docsUrl: row.docs_url,
    domain: row.domain,
    logoUrl: row.logo_url,
    tier: row.tier,
    // numeric comes back as a string from PostgREST.
    estMonthlyCostUsd:
      row.est_monthly_cost_usd === null ? null : Number(row.est_monthly_cost_usd),
    pricingNote: row.pricing_note,
    installLanguage: row.install_language,
    installCommand: row.install_command,
    createdAt: row.created_at,
  }
}

export async function getStack(sessionId: string): Promise<StackItem[]> {
  if (!isUuid(sessionId)) return []
  const supabase = createClient(await cookies())
  const { data, error } = await supabase
    .from("project_stack_items")
    .select(STACK_COLUMNS)
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true })
  if (error || !data) return []
  return (data as unknown as StackRow[]).map(toStackItem)
}

export type { StackRow }
