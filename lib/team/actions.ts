"use server"

import { randomBytes } from "node:crypto"
import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { z } from "zod"

import { catalogInstallCommand, getCatalog } from "@/lib/ai/catalog"
import { getCurrentUser } from "@/lib/auth/dal"
import { limitAccount } from "@/lib/rate-limit"
import { createClient } from "@/lib/supabase/server"
import {
  getMembership,
  ownsTeamPlan,
  sharedWithMyTeam,
  teamDb,
} from "@/lib/team/queries"
import type { Membership, StackReaction } from "@/lib/team/types"
import { TEAM_SEATS } from "@/lib/pricing"

export type TeamResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string }

const SIGNED_OUT = {
  ok: false as const,
  error: "Your session expired. Log in again.",
}
const UNAVAILABLE = {
  ok: false as const,
  error: "Teams aren't available right now. Try again later.",
}
const NO_TEAM = { ok: false as const, error: "You're not on a team." }
const OWNER_ONLY = {
  ok: false as const,
  error: "Only the team owner can do that.",
}
const INACTIVE = {
  ok: false as const,
  error:
    "This team's Team plan isn't active. The owner can renew it in Settings → Billing.",
}

const uuid = z.uuid()
const teamName = z
  .string()
  .transform((s) => s.replace(/\s+/g, " ").trim())
  .pipe(
    z
      .string()
      .min(1, "Give your team a name.")
      .max(60, "Keep the name under 60 characters.")
  )

/** Unguessable invite secret (24 URL-safe characters). */
function newInviteToken() {
  return randomBytes(18).toString("base64url")
}

type Context =
  | { error: { ok: false; error: string } }
  | {
      user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>
      db: NonNullable<ReturnType<typeof teamDb>>
      membership: Membership | null
    }

/**
 * The caller, their seat and the service-role client, or an error result.
 * Every action in this file is a write, so this also applies the account
 * rate limit.
 */
async function context(): Promise<Context> {
  const user = await getCurrentUser()
  if (!user) return { error: SIGNED_OUT }
  const limited = await limitAccount(user.id)
  if (limited) return { error: { ok: false, error: limited } }
  const db = teamDb()
  if (!db) return { error: UNAVAILABLE }
  const membership = await getMembership()
  return { user, db, membership }
}

async function ownerPlanActive(
  db: NonNullable<ReturnType<typeof teamDb>>,
  membership: Membership
) {
  const { data } = await db
    .from("teams")
    .select("owner_id")
    .eq("id", membership.teamId)
    .maybeSingle()
  const ownerId = (data as { owner_id: string } | null)?.owner_id
  return ownerId ? ownsTeamPlan(db, ownerId) : false
}

function refresh() {
  revalidatePath("/team")
  // The plan (navbar, AI model, limits) can change with team membership.
  revalidatePath("/", "layout")
}

// -----------------------------------------------------------------------------
// Owner: create, rename, invite link, members, delete
// -----------------------------------------------------------------------------

export async function createTeam(name: string): Promise<TeamResult> {
  const parsed = teamName.safeParse(name)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid name.",
    }
  }
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { user, db, membership } = ctx
  if (membership) {
    return {
      ok: false,
      error: `You're already on ${membership.teamName}. Leave it first to start your own team.`,
    }
  }
  if (!(await ownsTeamPlan(db, user.id))) {
    return {
      ok: false,
      error: "Creating a team needs your own Team plan subscription.",
    }
  }

  const { data, error } = await db
    .from("teams")
    .insert({
      owner_id: user.id,
      name: parsed.data,
      invite_token: newInviteToken(),
    })
    .select("id")
    .single()
  if (error?.code === "23505") {
    return { ok: false, error: "You already have a team. Reload the page." }
  }
  if (error || !data) {
    return { ok: false, error: "Couldn't create the team. Try again." }
  }
  const teamId = (data as { id: string }).id
  const { error: seatError } = await db
    .from("team_members")
    .insert({ team_id: teamId, user_id: user.id, role: "owner" })
  if (seatError) {
    await db.from("teams").delete().eq("id", teamId)
    return { ok: false, error: "Couldn't create the team. Try again." }
  }

  refresh()
  return { ok: true }
}

export async function renameTeam(name: string): Promise<TeamResult> {
  const parsed = teamName.safeParse(name)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid name.",
    }
  }
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { db, membership } = ctx
  if (!membership) return NO_TEAM
  if (membership.role !== "owner") return OWNER_ONLY

  const { error } = await db
    .from("teams")
    .update({ name: parsed.data })
    .eq("id", membership.teamId)
  if (error) return { ok: false, error: "Couldn't rename the team. Try again." }
  refresh()
  return { ok: true }
}

/** New invite link; links shared before stop working. */
export async function resetInviteLink(): Promise<TeamResult<string>> {
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { db, membership } = ctx
  if (!membership) return NO_TEAM
  if (membership.role !== "owner") return OWNER_ONLY

  const token = newInviteToken()
  const { error } = await db
    .from("teams")
    .update({ invite_token: token })
    .eq("id", membership.teamId)
  if (error) return { ok: false, error: "Couldn't reset the link. Try again." }
  revalidatePath("/team")
  return { ok: true, data: token }
}

export async function removeMember(userId: string): Promise<TeamResult> {
  if (!uuid.safeParse(userId).success)
    return { ok: false, error: "Invalid member." }
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { user, db, membership } = ctx
  if (!membership) return NO_TEAM
  if (membership.role !== "owner") return OWNER_ONLY
  if (userId === user.id) {
    return {
      ok: false,
      error: "You can't remove yourself. Delete the team instead.",
    }
  }

  const { data, error } = await db
    .from("team_members")
    .delete()
    .eq("team_id", membership.teamId)
    .eq("user_id", userId)
    .eq("role", "member")
    .select("user_id")
  if (error)
    return { ok: false, error: "Couldn't remove this member. Try again." }
  if (!data?.length)
    return { ok: false, error: "They're no longer on the team." }
  // Their projects stop being shared with the team.
  await db
    .from("team_shared_projects")
    .delete()
    .eq("team_id", membership.teamId)
    .eq("shared_by", userId)

  refresh()
  return { ok: true }
}

/** Disband the team: every seat, shared stack and favorite goes with it. */
export async function deleteTeam(): Promise<TeamResult> {
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { db, membership } = ctx
  if (!membership) return NO_TEAM
  if (membership.role !== "owner") return OWNER_ONLY

  const { error } = await db.from("teams").delete().eq("id", membership.teamId)
  if (error) return { ok: false, error: "Couldn't delete the team. Try again." }
  refresh()
  return { ok: true }
}

// -----------------------------------------------------------------------------
// Members: join, leave
// -----------------------------------------------------------------------------

export async function joinTeam(token: string): Promise<TeamResult> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) {
    return { ok: false, error: "This invite link isn't valid." }
  }
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { user, db, membership } = ctx

  const { data } = await db
    .from("teams")
    .select("id, name, owner_id")
    .eq("invite_token", token)
    .maybeSingle()
  if (!data) {
    return {
      ok: false,
      error:
        "This invite link was reset or the team no longer exists. Ask for a new one.",
    }
  }
  const team = data as { id: string; name: string; owner_id: string }
  if (membership?.teamId === team.id) return { ok: true }
  if (membership) {
    return {
      ok: false,
      error: `You're already on ${membership.teamName}. Leave it first in Team settings.`,
    }
  }
  if (!(await ownsTeamPlan(db, team.owner_id))) return INACTIVE

  const { error } = await db
    .from("team_members")
    .insert({ team_id: team.id, user_id: user.id, role: "member" })
  if (error?.message?.includes("team_full")) {
    return {
      ok: false,
      error: `${team.name} has all ${TEAM_SEATS} seats taken. Ask the owner to free one.`,
    }
  }
  if (error?.code === "23505") {
    return { ok: false, error: "You're already on a team." }
  }
  if (error) return { ok: false, error: "Couldn't join the team. Try again." }

  refresh()
  return { ok: true }
}

export async function leaveTeam(): Promise<TeamResult> {
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { user, db, membership } = ctx
  if (!membership) return NO_TEAM
  if (membership.role === "owner") {
    return { ok: false, error: "Owners can't leave. Delete the team instead." }
  }

  const { error } = await db
    .from("team_members")
    .delete()
    .eq("team_id", membership.teamId)
    .eq("user_id", user.id)
  if (error) return { ok: false, error: "Couldn't leave the team. Try again." }
  await db
    .from("team_shared_projects")
    .delete()
    .eq("team_id", membership.teamId)
    .eq("shared_by", user.id)

  refresh()
  return { ok: true }
}

// -----------------------------------------------------------------------------
// Shared project stacks and team favorites
// -----------------------------------------------------------------------------

/** Share (or stop sharing) one of your project chats' stack with the team. */
export async function setProjectShared(
  sessionId: string,
  shared: boolean
): Promise<TeamResult> {
  if (!uuid.safeParse(sessionId).success)
    return { ok: false, error: "Invalid project." }
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { user, db, membership } = ctx
  if (!membership) return NO_TEAM

  // RLS on chat_sessions: only the caller's own chats are visible here.
  const supabase = createClient(await cookies())
  const { data: own } = await supabase
    .from("chat_sessions")
    .select("id")
    .eq("id", sessionId)
    .maybeSingle()
  if (!own) {
    return {
      ok: false,
      error: "Send a message first: the project isn't saved yet.",
    }
  }

  if (shared) {
    if (!(await ownerPlanActive(db, membership))) return INACTIVE
    const { error } = await db.from("team_shared_projects").upsert(
      {
        team_id: membership.teamId,
        session_id: sessionId,
        shared_by: user.id,
      },
      { onConflict: "team_id,session_id", ignoreDuplicates: true }
    )
    if (error)
      return { ok: false, error: "Couldn't share this project. Try again." }
  } else {
    const { error } = await db
      .from("team_shared_projects")
      .delete()
      .eq("team_id", membership.teamId)
      .eq("session_id", sessionId)
      .eq("shared_by", user.id)
    if (error) return { ok: false, error: "Couldn't stop sharing. Try again." }
  }

  revalidatePath("/team")
  return { ok: true }
}

/** Add an API to (or remove it from) the team's favorites. */
export async function setTeamFavorite(
  apiId: string,
  favorite: boolean
): Promise<TeamResult> {
  if (!uuid.safeParse(apiId).success)
    return { ok: false, error: "Invalid API." }
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { user, db, membership } = ctx
  if (!membership) return NO_TEAM

  if (favorite) {
    if (!(await ownerPlanActive(db, membership))) return INACTIVE
    const { error } = await db
      .from("team_favorites")
      .upsert(
        { team_id: membership.teamId, api_id: apiId, added_by: user.id },
        { onConflict: "team_id,api_id", ignoreDuplicates: true }
      )
    // 23503: no such API.
    if (error) {
      return {
        ok: false,
        error:
          error.code === "23503"
            ? "That API no longer exists."
            : "Couldn't add it to team favorites. Try again.",
      }
    }
  } else {
    const { error } = await db
      .from("team_favorites")
      .delete()
      .eq("team_id", membership.teamId)
      .eq("api_id", apiId)
    if (error) return { ok: false, error: "Couldn't remove it. Try again." }
  }

  revalidatePath("/team")
  return { ok: true }
}

// -----------------------------------------------------------------------------
// Collaborating on shared stacks: edit, react, comment
// -----------------------------------------------------------------------------
//
// Anyone on the team can edit a stack that's shared with the team. Every
// write first checks the caller's seat and that this stack is shared with
// their team (sharedWithMyTeam), then writes with the service role.

const NOT_SHARED = {
  ok: false as const,
  error: "This stack isn't shared with your team anymore.",
}

type SharedStackContext =
  | { error: { ok: false; error: string } }
  | {
      user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>
      db: NonNullable<ReturnType<typeof teamDb>>
      membership: Membership
    }

/** Session, seat, active plan and the shared-stack check, in one go. */
async function sharedStack(sessionId: string): Promise<SharedStackContext> {
  if (!uuid.safeParse(sessionId).success) return { error: NOT_SHARED }
  const user = await getCurrentUser()
  if (!user) return { error: SIGNED_OUT }
  const limited = await limitAccount(user.id)
  if (limited) return { error: { ok: false, error: limited } }
  const shared = await sharedWithMyTeam(sessionId)
  if (!shared) return { error: NOT_SHARED }
  if (!(await ownerPlanActive(shared.db, shared.membership))) {
    return { error: INACTIVE }
  }
  return { user, ...shared }
}

const TIER_BY_PRICING = {
  Free: "free",
  Freemium: "freemium",
  Paid: "paid",
} as const

/** Add a catalog API to a stack shared with your team. */
export async function addApiToSharedStack(
  sessionId: string,
  slug: string
): Promise<TeamResult> {
  const ctx = await sharedStack(sessionId)
  if ("error" in ctx) return ctx.error
  const { user, db } = ctx

  const entry = (await getCatalog()).find((e) => e.slug === slug)
  if (!entry) return { ok: false, error: "That API isn't in the catalog." }

  // Install line in the project's language and package manager, if known.
  const { data: session } = await db
    .from("chat_sessions")
    .select("language, package_manager")
    .eq("id", sessionId)
    .maybeSingle()
  const { language, package_manager } = (session ?? {}) as {
    language?: string | null
    package_manager?: string | null
  }
  const installCommand = language
    ? catalogInstallCommand(entry, language, package_manager)
    : null

  const row = {
    session_id: sessionId,
    source: "catalog",
    api_id: entry.id,
    slug: entry.slug,
    name: entry.name,
    docs_url: entry.docsUrl,
    logo_url: entry.logoUrl,
    tier: TIER_BY_PRICING[entry.pricing],
    est_monthly_cost_usd: entry.pricing === "Free" ? 0 : null,
    pricing_note: null,
    install_language: installCommand ? language : null,
    install_command: installCommand,
    added_by: user.id,
  }
  let { error } = await db.from("project_stack_items").insert(row)
  // PGRST204: `added_by` missing (collaboration migration not applied).
  if (error?.code === "PGRST204") {
    const { added_by: _omit, ...withoutAuthor } = row
    void _omit
    ;({ error } = await db.from("project_stack_items").insert(withoutAuthor))
  }
  if (error?.code === "23505") {
    return { ok: false, error: `${entry.name} is already in this stack.` }
  }
  if (error) return { ok: false, error: "Couldn't add the API. Try again." }

  revalidatePath("/team")
  return { ok: true }
}

/** Remove an API from a stack shared with your team. */
export async function removeFromSharedStack(
  sessionId: string,
  itemId: string
): Promise<TeamResult> {
  if (!uuid.safeParse(itemId).success)
    return { ok: false, error: "Invalid API." }
  const ctx = await sharedStack(sessionId)
  if ("error" in ctx) return ctx.error

  const { error } = await ctx.db
    .from("project_stack_items")
    .delete()
    .eq("id", itemId)
    .eq("session_id", sessionId)
  if (error) return { ok: false, error: "Couldn't remove the API. Try again." }
  revalidatePath("/team")
  return { ok: true }
}

const REACTIONS: readonly StackReaction[] = ["up", "down", "review"]

/** Set (or clear, with null) your reaction to an API in a shared stack. */
export async function reactToStackItem(
  sessionId: string,
  itemId: string,
  reaction: StackReaction | null
): Promise<TeamResult> {
  if (!uuid.safeParse(itemId).success)
    return { ok: false, error: "Invalid API." }
  if (reaction !== null && !REACTIONS.includes(reaction)) {
    return { ok: false, error: "Invalid reaction." }
  }
  const ctx = await sharedStack(sessionId)
  if ("error" in ctx) return ctx.error
  const { user, db, membership } = ctx

  // The item must belong to this shared stack.
  const { data: item } = await db
    .from("project_stack_items")
    .select("id")
    .eq("id", itemId)
    .eq("session_id", sessionId)
    .maybeSingle()
  if (!item) return { ok: false, error: "That API was removed from the stack." }

  const { error } = reaction
    ? await db.from("team_stack_reactions").upsert(
        {
          team_id: membership.teamId,
          item_id: itemId,
          user_id: user.id,
          reaction,
        },
        { onConflict: "item_id,user_id" }
      )
    : await db
        .from("team_stack_reactions")
        .delete()
        .eq("item_id", itemId)
        .eq("user_id", user.id)
  if (error)
    return { ok: false, error: "Couldn't save your reaction. Try again." }
  revalidatePath("/team")
  return { ok: true }
}

const commentBody = z
  .string()
  .transform((s) => s.trim())
  .pipe(
    z
      .string()
      .min(1, "Write a comment first.")
      .max(2000, "Keep comments under 2,000 characters.")
  )

/** Comment on a stack shared with your team. */
export async function addStackComment(
  sessionId: string,
  body: string
): Promise<TeamResult> {
  const parsed = commentBody.safeParse(body)
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid comment.",
    }
  }
  const ctx = await sharedStack(sessionId)
  if ("error" in ctx) return ctx.error

  const { error } = await ctx.db.from("team_stack_comments").insert({
    team_id: ctx.membership.teamId,
    session_id: sessionId,
    user_id: ctx.user.id,
    body: parsed.data,
  })
  if (error)
    return { ok: false, error: "Couldn't post your comment. Try again." }
  revalidatePath("/team")
  return { ok: true }
}

/** Delete a comment: your own, or any comment if you own the team. */
export async function deleteStackComment(
  commentId: string
): Promise<TeamResult> {
  if (!uuid.safeParse(commentId).success)
    return { ok: false, error: "Invalid comment." }
  const ctx = await context()
  if ("error" in ctx) return ctx.error
  const { user, db, membership } = ctx
  if (!membership) return NO_TEAM

  let query = db
    .from("team_stack_comments")
    .delete()
    .eq("id", commentId)
    .eq("team_id", membership.teamId)
  if (membership.role !== "owner") query = query.eq("user_id", user.id)
  const { data, error } = await query.select("id")
  if (error)
    return { ok: false, error: "Couldn't delete the comment. Try again." }
  if (!data?.length)
    return { ok: false, error: "You can only delete your own comments." }
  revalidatePath("/team")
  return { ok: true }
}
