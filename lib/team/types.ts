import type { Language } from "@/lib/apis/constants"
import type { Api } from "@/lib/apis/types"
import type { StackItem } from "@/lib/ai/types"

export type TeamRole = "owner" | "member"

/** The signed-in user's seat, if any. */
export type Membership = {
  teamId: string
  teamName: string
  role: TeamRole
}

export type TeamMember = {
  userId: string
  name: string
  email: string | null
  avatarUrl: string | null
  role: TeamRole
  joinedAt: string
  isYou: boolean
}

export type Team = {
  id: string
  name: string
  /** The viewer's role. */
  role: TeamRole
  /** Invite link secret; owners only (null for members or when disabled). */
  inviteToken: string | null
  /** The owner's Team subscription is active, so seats are on. */
  planActive: boolean
  members: TeamMember[]
  createdAt: string
}

export type StackReaction = "up" | "down" | "review"

export type ReactionSummary = Record<StackReaction, number> & {
  /** The viewer's own reaction. */
  mine: StackReaction | null
  /** Who reacted how, for tooltips. */
  people: { name: string; reaction: StackReaction }[]
}

/** An API in a shared stack, with team context. */
export type SharedStackItem = StackItem & {
  /** Teammate who added it from the Team page (null: the project owner). */
  addedBy: string | null
  reactions: ReactionSummary
}

export type StackComment = {
  id: string
  body: string
  createdAt: string
  author: {
    userId: string
    name: string
    avatarUrl: string | null
    isYou: boolean
  }
}

/**
 * A project chat shared with the team: its stack (editable by the whole
 * team), per-API reactions and a comment thread.
 */
export type SharedProject = {
  sessionId: string
  title: string
  language: Language | null
  sharedAt: string
  sharedBy: { userId: string; name: string; isYou: boolean }
  stack: SharedStackItem[]
  comments: StackComment[]
}

/** One of the viewer's own projects that could be shared with the team. */
export type ShareableProject = {
  id: string
  title: string
  language: Language | null
  stackCount: number
  updatedAt: string
}

export type TeamFavorite = Api & {
  addedAt: string
  addedBy: string | null
}

/** What the invite page shows before someone joins. */
export type InvitePreview =
  | {
      status: "ok" | "full" | "inactive"
      teamName: string
      ownerName: string
      seatsUsed: number
    }
  | { status: "member"; teamName: string }
  | { status: "other-team"; teamName: string }
  | { status: "invalid" }
