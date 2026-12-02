"use server"

import { cookies } from "next/headers"
import { z } from "zod"

import { findCatalogEntry, getCatalog } from "@/lib/ai/catalog"
import {
  STACK_COLUMNS,
  isUuid,
  toStackItem,
  type StackRow,
} from "@/lib/ai/queries"
import { recommendationOptionSchema } from "@/lib/ai/schemas"
import type { StackItem } from "@/lib/ai/types"
import { getCurrentUser } from "@/lib/auth/dal"
import { limitAccount, rateLimit } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string }

const SIGNED_OUT = { ok: false as const, error: "Log in to use the AI Workspace." }
const INVALID = { ok: false as const, error: "Invalid chat." }

/** Signed in, and within the account write limit: the user id, or an error. */
async function guard(): Promise<
  { userId: string } | { ok: false; error: string }
> {
  const user = await getCurrentUser()
  if (!user) return SIGNED_OUT
  const limited = await limitAccount(user.id)
  return limited ? { ok: false, error: limited } : { userId: user.id }
}

// -----------------------------------------------------------------------------
// Chats (sidebar)
// -----------------------------------------------------------------------------

export async function renameChat(
  id: string,
  title: string
): Promise<ActionResult> {
  if (!isUuid(id)) return INVALID
  const clean = title.replace(/\s+/g, " ").trim().slice(0, 120)
  if (!clean) return { ok: false, error: "Title can't be empty." }
  const allowed = await guard()
  if ("error" in allowed) return allowed

  const supabase = createClient(await cookies())
  const { error } = await supabase
    .from("chat_sessions")
    .update({ title: clean })
    .eq("id", id)
  if (error) return { ok: false, error: "Couldn't rename this chat." }
  return { ok: true }
}

export async function setChatPinned(
  id: string,
  pinned: boolean
): Promise<ActionResult> {
  if (!isUuid(id)) return INVALID
  const allowed = await guard()
  if ("error" in allowed) return allowed

  const supabase = createClient(await cookies())
  const { error } = await supabase
    .from("chat_sessions")
    .update({ pinned: Boolean(pinned) })
    .eq("id", id)
  if (error) return { ok: false, error: "Couldn't update this chat." }
  return { ok: true }
}

export async function deleteChat(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return INVALID
  const allowed = await guard()
  if ("error" in allowed) return allowed

  const supabase = createClient(await cookies())
  // Messages and stack items go with it (on delete cascade).
  const { error } = await supabase.from("chat_sessions").delete().eq("id", id)
  if (error) return { ok: false, error: "Couldn't delete this chat." }
  return { ok: true }
}

// -----------------------------------------------------------------------------
// Project Stack
// -----------------------------------------------------------------------------

const addToStackSchema = z.object({
  sessionId: z.string(),
  option: recommendationOptionSchema,
  /** Also suggest this (external) API for the catalog. */
  submitToCatalog: z.boolean().default(false),
})

/**
 * Add a recommended API to the chat's Project Stack. Catalog membership is
 * re-checked on the server rather than trusted from the client.
 */
export async function addToStack(
  input: z.input<typeof addToStackSchema>
): Promise<ActionResult<StackItem>> {
  const parsed = addToStackSchema.safeParse(input)
  if (!parsed.success || !isUuid(parsed.data.sessionId)) {
    return { ok: false, error: "Invalid API." }
  }
  const { sessionId, option, submitToCatalog } = parsed.data
  const allowed = await guard()
  if ("error" in allowed) return allowed

  const entry = findCatalogEntry(
    await getCatalog(),
    option.catalogSlug,
    option.name
  )
  const supabase = createClient(await cookies())

  const row = {
    session_id: sessionId,
    source: entry ? "catalog" : "web",
    api_id: entry?.id ?? null,
    slug: entry?.slug ?? null,
    name: entry?.name ?? option.name,
    docs_url: entry?.docsUrl ?? option.docsUrl,
    domain: option.domain || null,
    logo_url: entry?.logoUrl ?? null,
    tier: option.tier,
    est_monthly_cost_usd: option.estMonthlyCostUsd,
    pricing_note: option.pricingSummary,
    install_language: option.install.language,
    install_command: option.install.command,
  }

  let { data, error } = await supabase
    .from("project_stack_items")
    .insert(row)
    .select(STACK_COLUMNS)
    .single()

  // 23505 = already in this stack: return the existing row.
  if (error?.code === "23505") {
    ;({ data, error } = await supabase
      .from("project_stack_items")
      .select(STACK_COLUMNS)
      .eq("session_id", sessionId)
      .ilike("name", row.name.replace(/[%_]/g, "\\$&"))
      .limit(1)
      .single())
  }
  if (error || !data) {
    return { ok: false, error: "Couldn't add this API to your stack." }
  }

  // Same daily cap as the Submit page (rateLimit "submitApi"): a stack
  // must not become a way around it. Over the cap, the API still joins the
  // stack; it just isn't sent for review.
  const submitAllowed =
    submitToCatalog &&
    !entry &&
    (await rateLimit("submitApi", allowed.userId)).ok
  if (submitAllowed) {
    const pricing =
      option.tier === "free" ? "Free" : option.tier === "freemium" ? "Freemium" : "Paid"
    const { error: submitError } = await supabase.from("api_submissions").insert({
      name: option.name,
      docs_url: option.docsUrl,
      website_url: option.websiteUrl,
      pricing,
      summary: option.whyItFits.slice(0, 600),
    })
    // A duplicate suggestion (23505) is fine; anything else is reported but
    // the stack item is already saved.
    if (submitError && submitError.code !== "23505") {
      return {
        ok: false,
        error: "Added to your stack, but the catalog suggestion failed.",
      }
    }
  }

  return { ok: true, data: toStackItem(data as unknown as StackRow) }
}

export async function removeFromStack(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: "Invalid item." }
  const allowed = await guard()
  if ("error" in allowed) return allowed

  const supabase = createClient(await cookies())
  const { error } = await supabase
    .from("project_stack_items")
    .delete()
    .eq("id", id)
  if (error) return { ok: false, error: "Couldn't remove this API." }
  return { ok: true }
}
