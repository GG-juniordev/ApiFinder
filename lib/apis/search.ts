import type { ApiSearchItem } from "@/lib/apis/types"

/**
 * Small, dependency-free fuzzy ranker for the ⌘K palette (~50 items, runs on
 * every keystroke in well under a millisecond).
 *
 * Every query token must match somewhere. Scores favour, in order:
 * exact name > name prefix > word prefix > substring > fuzzy subsequence,
 * and name > languages/category/protocol > tagline.
 */

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
}

/** Characters of `needle` appear in order in `haystack` (gaps allowed). */
function isSubsequence(needle: string, haystack: string) {
  let i = 0
  for (const ch of haystack) {
    if (ch === needle[i]) i++
    if (i === needle.length) return true
  }
  return false
}

function scoreField(token: string, field: string, weight: number) {
  if (!field) return 0
  if (field === token) return 100 * weight
  if (field.startsWith(token)) return 60 * weight
  if (field.split(/[\s\-/&.]+/).some((word) => word.startsWith(token))) {
    return 40 * weight
  }
  if (field.includes(token)) return 25 * weight
  if (token.length >= 3 && isSubsequence(token, field)) return 8 * weight
  return 0
}

type Indexed = {
  item: ApiSearchItem
  name: string
  meta: string[]
  tagline: string
}

export function buildSearchIndex(items: ApiSearchItem[]): Indexed[] {
  return items.map((item) => ({
    item,
    name: normalize(item.name),
    meta: [
      ...item.languages.map(normalize),
      // "JS/TS" style aliases so "js" or "ts" finds TypeScript SDKs.
      ...(item.languages.includes("TypeScript")
        ? ["javascript", "js", "ts", "node"]
        : []),
      ...(item.languages.includes("C++") ? ["cpp", "c++"] : []),
      normalize(item.category),
      normalize(item.protocol),
      normalize(item.pricing),
    ],
    tagline: normalize(item.tagline),
  }))
}

/** Below this, a token only matched as a loose subsequence (see scoreField). */
const FUZZY_ONLY = 25

export type RankedApi = {
  item: ApiSearchItem
  score: number
  /** Some token matched only as a fuzzy subsequence (typo-level match). */
  fuzzy: boolean
}

export function rankApis(index: Indexed[], query: string): RankedApi[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean)
  if (tokens.length === 0) {
    return index.map((entry) => ({ item: entry.item, score: 0, fuzzy: false }))
  }

  const scored: RankedApi[] = []

  for (const entry of index) {
    let total = 0
    let fuzzy = false
    let matchedAll = true

    for (const token of tokens) {
      const best = Math.max(
        scoreField(token, entry.name, 3),
        ...entry.meta.map((field) => scoreField(token, field, 2)),
        scoreField(token, entry.tagline, 1)
      )
      if (best === 0) {
        matchedAll = false
        break
      }
      if (best < FUZZY_ONLY) fuzzy = true
      total += best
    }

    if (matchedAll) scored.push({ item: entry.item, score: total, fuzzy })
  }

  return scored.sort((a, b) => b.score - a.score)
}

export function searchApis(index: Indexed[], query: string): ApiSearchItem[] {
  return rankApis(index, query).map((r) => r.item)
}

/**
 * Suggestions: like searchApis, but typo-level matches are only kept when
 * nothing matches properly ("strpe" → Stripe; "email" → no random fuzz).
 * Among typo-level matches, only those close to the best one survive.
 */
export function suggestApis(index: Indexed[], query: string, limit: number): ApiSearchItem[] {
  const ranked = rankApis(index, query)
  const strong = ranked.filter((r) => !r.fuzzy)
  if (strong.length > 0) return strong.slice(0, limit).map((r) => r.item)
  const top = ranked[0]?.score ?? 0
  return ranked
    .filter((r) => r.score >= top * 0.75)
    .slice(0, limit)
    .map((r) => r.item)
}
