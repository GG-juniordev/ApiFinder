import { cache } from "react"
import type { SupabaseClient } from "@supabase/supabase-js"

import { STACK_COLUMNS, toStackItem, type StackRow } from "@/lib/ai/queries"
import { LANGUAGES, type Language } from "@/lib/apis/constants"
import { toApi, withApiColumns, type ApiRow } from "@/lib/apis/queries"
import { getCurrentUser } from "@/lib/auth/dal"
import { TEAM_SEATS } from "@/lib/pricing"
import { createAdminClient } from "@/lib/supabase/admin"
import type {
  InvitePreview,
  Membership,
  ReactionSummary,
  SharedProject,
  SharedStackItem,
  StackComment,
  StackReaction,
  Team,
  TeamFavorite,
  TeamMember,
  TeamRole,
} from "@/lib/team/types"

/**
 * Team reads. The team tables are service-role only (see the teams
 * migration), so every function here first resolves the signed-in user and
 * their seat, and only ever returns data for that user's own team.
 * Missing tables (migration not applied) degrade to "no team".
 */

export function teamDb(): SupabaseClient | null {
  try {
    return createAdminClient()
  } catch {
    return null
  }
}

/** The signed-in user's team seat (cached per request). */
export const getMembership = cache(async (): Promise<Membership | null> => {
  const user = await getCurrentUser()
  const db = user && teamDb()
  if (!user || !db) return null
  const { data, error } = await db
    .from("team_members")
    .select("team_id, role, teams(name)")
    .eq("user_id", user.id)
    .maybeSingle()
  if (error || !data) return null
  const row = data as unknown as {
    team_id: string
    role: TeamRole
    teams: { name: string } | null
  }
  return {
    teamId: row.team_id,
    teamName: row.teams?.name ?? "Your team",
    role: row.role,
  }
})

type Person = { name: string; email: string | null; avatarUrl: string | null }

/** Display name, email and avatar for a few users (profile first, then auth). */
async function people(
  db: SupabaseClient,
  ids: string[]
): Promise<Map<string, Person>> {
  const unique = [...new Set(ids)]
  const result = new Map<string, Person>()
  if (!unique.length) return result

  const [{ data: profiles }, users] = await Promise.all([
    db
      .from("profiles")
      .select("user_id, display_name, avatar_url")
      .in("user_id", unique),
    Promise.all(
      unique.map((id) =>
        db.auth.admin
          .getUserById(id)
          .then(({ data }) => data.user)
          .catch(() => null)
      )
    ),
  ])
  const profileById = new Map(
    (
      (profiles ?? []) as {
        user_id: string
        display_name: string | null
        avatar_url: string | null
      }[]
    ).map((p) => [p.user_id, p])
  )

  unique.forEach((id, i) => {
    const profile = profileById.get(id)
    const user = users[i]
    const meta = (user?.user_metadata ?? {}) as Record<string, unknown>
    const metaName = [meta.full_name, meta.name, meta.user_name].find(
      (v): v is string => typeof v === "string" && v.trim().length > 0
    )
    const email = user?.email ?? null
    result.set(id, {
      name:
        profile?.display_name ||
        metaName ||
        (email ? email.split("@")[0] : null) ||
        "Teammate",
      email,
      avatarUrl:
        profile?.avatar_url ||
        (typeof meta.avatar_url === "string" ? meta.avatar_url : null),
    })
  })
  return result
}

/** Whether a user pays for an active Team subscription themselves. */
export async function ownsTeamPlan(db: SupabaseClient, userId: string) {
  const { data } = await db
    .from("user_plans")
    .select("plan")
    .eq("user_id", userId)
    .maybeSingle()
  return (data as { plan: string } | null)?.plan === "team"
}

/** The viewer's team with its members (null without a seat). */
export async function getTeam(): Promise<Team | null> {
  const [user, membership] = await Promise.all([
    getCurrentUser(),
    getMembership(),
  ])
  const db = teamDb()
  if (!user || !membership || !db) return null

  const [{ data: team }, { data: memberRows }] = await Promise.all([
    db
      .from("teams")
      .select("id, name, owner_id, invite_token, created_at")
      .eq("id", membership.teamId)
      .maybeSingle(),
    db
      .from("team_members")
      .select("user_id, role, joined_at")
      .eq("team_id", membership.teamId)
      .order("joined_at", { ascending: true }),
  ])
  if (!team) return null
  const row = team as {
    id: string
    name: string
    owner_id: string
    invite_token: string | null
    created_at: string
  }
  const rows = (memberRows ?? []) as {
    user_id: string
    role: TeamRole
    joined_at: string
  }[]
  const [byId, planActive] = await Promise.all([
    people(
      db,
      rows.map((m) => m.user_id)
    ),
    ownsTeamPlan(db, row.owner_id),
  ])

  const members: TeamMember[] = rows
    .map((m) => {
      const person = byId.get(m.user_id)
      return {
        userId: m.user_id,
        name: person?.name ?? "Teammate",
        email: person?.email ?? null,
        avatarUrl: person?.avatarUrl ?? null,
        role: m.role,
        joinedAt: m.joined_at,
        isYou: m.user_id === user.id,
      }
    })
    // Owner first, then by join date.
    .sort((a, b) => (a.role === b.role ? 0 : a.role === "owner" ? -1 : 1))

  return {
    id: row.id,
    name: row.name,
    role: membership.role,
    inviteToken: membership.role === "owner" ? row.invite_token : null,
    planActive,
    members,
    createdAt: row.created_at,
  }
}

/** Project stacks shared with the viewer's team, newest first. */
export async function getSharedProjects(): Promise<SharedProject[]> {
  const [user, membership] = await Promise.all([
    getCurrentUser(),
    getMembership(),
  ])
  const db = teamDb()
  if (!user || !membership || !db) return []

  const { data, error } = await db
    .from("team_shared_projects")
    .select("session_id, shared_by, shared_at, chat_sessions(title, language)")
    .eq("team_id", membership.teamId)
    .order("shared_at", { ascending: false })
    .limit(100)
  if (error || !data?.length) return []
  const shares = data as unknown as {
    session_id: string
    shared_by: string
    shared_at: string
    chat_sessions: { title: string; language: string | null } | null
  }[]

  const sessionIds = shares.map((s) => s.session_id)

  // Stack items (with who added them; older schemas lack `added_by`),
  // the comment threads, and every reaction on these stacks.
  const fetchItems = (columns: string) =>
    db
      .from("project_stack_items")
      .select(columns)
      .in("session_id", sessionIds)
      .order("created_at", { ascending: true })
  let items = await fetchItems(`session_id, added_by, ${STACK_COLUMNS}`)
  if (items.error) items = await fetchItems(`session_id, ${STACK_COLUMNS}`)

  const [{ data: commentRows }, { data: reactionRows }] = await Promise.all([
    db
      .from("team_stack_comments")
      .select("id, session_id, user_id, body, created_at")
      .eq("team_id", membership.teamId)
      .in("session_id", sessionIds)
      .order("created_at", { ascending: true })
      .limit(1000),
    db
      .from("team_stack_reactions")
      .select("item_id, user_id, reaction")
      .eq("team_id", membership.teamId),
  ])
  const itemRows = (items.data ?? []) as unknown as (StackRow & {
    session_id: string
    added_by?: string | null
  })[]
  const comments = (commentRows ?? []) as {
    id: string
    session_id: string
    user_id: string
    body: string
    created_at: string
  }[]
  const reactions = (reactionRows ?? []) as {
    item_id: string
    user_id: string
    reaction: StackReaction
  }[]

  const byId = await people(db, [
    ...shares.map((s) => s.shared_by),
    ...itemRows.flatMap((i) => (i.added_by ? [i.added_by] : [])),
    ...comments.map((c) => c.user_id),
    ...reactions.map((r) => r.user_id),
  ])
  const nameOf = (id: string) => byId.get(id)?.name ?? "Teammate"

  const reactionsByItem = new Map<string, ReactionSummary>()
  for (const r of reactions) {
    const summary = reactionsByItem.get(r.item_id) ?? emptyReactions()
    summary[r.reaction] += 1
    summary.people.push({ name: nameOf(r.user_id), reaction: r.reaction })
    if (r.user_id === user.id) summary.mine = r.reaction
    reactionsByItem.set(r.item_id, summary)
  }

  const stacks = new Map<string, SharedStackItem[]>()
  for (const row of itemRows) {
    const list = stacks.get(row.session_id) ?? []
    list.push({
      ...toStackItem(row),
      addedBy: row.added_by ? nameOf(row.added_by) : null,
      reactions: reactionsByItem.get(row.id) ?? emptyReactions(),
    })
    stacks.set(row.session_id, list)
  }

  const threads = new Map<string, StackComment[]>()
  for (const c of comments) {
    const list = threads.get(c.session_id) ?? []
    list.push({
      id: c.id,
      body: c.body,
      createdAt: c.created_at,
      author: {
        userId: c.user_id,
        name: nameOf(c.user_id),
        avatarUrl: byId.get(c.user_id)?.avatarUrl ?? null,
        isYou: c.user_id === user.id,
      },
    })
    threads.set(c.session_id, list)
  }

  return shares
    .filter((s) => s.chat_sessions)
    .map((s) => ({
      sessionId: s.session_id,
      title: s.chat_sessions!.title,
      language: LANGUAGES.includes(s.chat_sessions!.language as Language)
        ? (s.chat_sessions!.language as Language)
        : null,
      sharedAt: s.shared_at,
      sharedBy: {
        userId: s.shared_by,
        name: nameOf(s.shared_by),
        isYou: s.shared_by === user.id,
      },
      stack: stacks.get(s.session_id) ?? [],
      comments: threads.get(s.session_id) ?? [],
    }))
}

function emptyReactions(): ReactionSummary {
  return { up: 0, down: 0, review: 0, mine: null, people: [] }
}

/**
 * The team a shared stack belongs to, if it's shared with the caller's team
 * (the check every collaborative write runs first).
 */
export async function sharedWithMyTeam(sessionId: string) {
  const membership = await getMembership()
  const db = teamDb()
  if (!membership || !db) return null
  const { data } = await db
    .from("team_shared_projects")
    .select("session_id")
    .eq("team_id", membership.teamId)
    .eq("session_id", sessionId)
    .maybeSingle()
  return data ? { db, membership } : null
}

/** Whether one of the viewer's chats is shared with their team. */
export async function isProjectShared(sessionId: string): Promise<boolean> {
  const membership = await getMembership()
  const db = teamDb()
  if (!membership || !db) return false
  const { data } = await db
    .from("team_shared_projects")
    .select("session_id")
    .eq("team_id", membership.teamId)
    .eq("session_id", sessionId)
    .maybeSingle()
  return Boolean(data)
}

/** The team's favorite APIs, most recently added first. */
export async function getTeamFavorites(): Promise<TeamFavorite[]> {
  const membership = await getMembership()
  const db = teamDb()
  if (!membership || !db) return []

  const { data, error } = await withApiColumns((columns) =>
    db
      .from("team_favorites")
      .select(`created_at, added_by, apis(${columns})`)
      .eq("team_id", membership.teamId)
      .order("created_at", { ascending: false })
  )
  if (error || !data) return []
  const rows = (
    data as unknown as {
      created_at: string
      added_by: string | null
      apis: ApiRow | null
    }[]
  ).filter((row) => row.apis)
  const byId = await people(
    db,
    rows.flatMap((row) => (row.added_by ? [row.added_by] : []))
  )
  return rows.map((row) => ({
    ...toApi(row.apis!),
    addedAt: row.created_at,
    addedBy: row.added_by ? (byId.get(row.added_by)?.name ?? null) : null,
  }))
}

/** IDs of the team's favorite APIs (empty without a team). */
export const getTeamFavoriteIds = cache(async (): Promise<Set<string>> => {
  const membership = await getMembership()
  const db = teamDb()
  if (!membership || !db) return new Set()
  const { data } = await db
    .from("team_favorites")
    .select("api_id")
    .eq("team_id", membership.teamId)
  return new Set(((data ?? []) as { api_id: string }[]).map((r) => r.api_id))
})

/** What an invite link points at, from the viewer's point of view. */
export async function getInvitePreview(token: string): Promise<InvitePreview> {
  const db = teamDb()
  if (!db || !/^[A-Za-z0-9_-]{16,64}$/.test(token)) return { status: "invalid" }

  const { data } = await db
    .from("teams")
    .select("id, name, owner_id")
    .eq("invite_token", token)
    .maybeSingle()
  if (!data) return { status: "invalid" }
  const team = data as { id: string; name: string; owner_id: string }

  const membership = await getMembership()
  if (membership?.teamId === team.id) {
    return { status: "member", teamName: team.name }
  }
  if (membership) return { status: "other-team", teamName: membership.teamName }

  const [{ count }, active, byId] = await Promise.all([
    db
      .from("team_members")
      .select("user_id", { count: "exact", head: true })
      .eq("team_id", team.id),
    ownsTeamPlan(db, team.owner_id),
    people(db, [team.owner_id]),
  ])
  const seatsUsed = count ?? 0
  return {
    status: !active ? "inactive" : seatsUsed >= TEAM_SEATS ? "full" : "ok",
    teamName: team.name,
    ownerName: byId.get(team.owner_id)?.name ?? "Your teammate",
    seatsUsed,
  }
}
