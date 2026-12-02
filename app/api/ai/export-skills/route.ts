import { generateText, Output } from "ai"
import { z } from "zod"

import { recommendedOptions, transcript } from "@/lib/ai/agent-prompt"
import { catalogInstallCommand, getCatalog, normalizeLanguage, type CatalogEntry } from "@/lib/ai/catalog"
import { languageLabel, packageManagerInfo, withPackageManager, type ChatContext } from "@/lib/ai/context"
import { modelConfig } from "@/lib/ai/models"
import { consumeAiMessage, dailyLimitMessage, getUserPlan, isLimited } from "@/lib/ai/plan"
import { getChatMessages, getSessionRow, getStack, isUuid } from "@/lib/ai/queries"
import { chatContextSchema } from "@/lib/ai/schemas"
import {
  buildBundle,
  TARGET_AGENTS,
  uniqueSlugs,
  type BundleApi,
  type BundleMeta,
  type ExportSkillsResponse,
} from "@/lib/ai/skills-bundle"
import { describeContext, SKILLS_EXPORT_SYSTEM } from "@/lib/ai/system-prompt"
import { toolingFor } from "@/lib/apis/agent-tooling"
import { getApiKeyFacts } from "@/lib/apis/queries"
import { getCurrentUser } from "@/lib/auth/dal"
import { rateLimit, tooManyRequests } from "@/lib/rate-limit"

/**
 * POST /api/ai/export-skills — the "Download Agent Skills (.zip)" bundle for
 * a project chat: per-API Claude Code skills, Cursor and Windsurf rules, MCP
 * configs, .env.example and a README.
 *
 * Facts (install commands, docs / key URLs, MCP servers) come from our data;
 * one structured Claude call adds descriptions, env vars, setup steps,
 * patterns and pitfalls. If that call fails the bundle is still returned
 * without the enrichment. Returns JSON (`apis` + `meta` to render files per
 * agent client-side, and `files` for `targetAgent`); the browser zips it.
 * Counts as one AI message against the free daily limit.
 */

export const maxDuration = 300

const MAX_APIS = 20
const MAX_CANDIDATES = 30
/** Output budget per API in the bundle, and caps per plan tier. */
const TOKENS_PER_API = 1_400
const MAX_TOKENS = { free: 12_000, paid: 32_000 }

const bodySchema = z.object({
  chatId: z.string().refine(isUuid, "Invalid chat id"),
  context: chatContextSchema,
  targetAgent: z.enum(TARGET_AGENTS).default("all"),
})

// Loose on purpose: lengths and formats are enforced in `clean()`, so a long
// string doesn't fail the whole export.
const enrichmentSchema = z.object({
  apis: z.array(
    z.object({
      key: z.string().describe("The API's key, copied exactly from the request"),
      reason: z.string().nullable().describe("Why you picked it (stack auto-pick), else null"),
      description: z.string(),
      envVars: z.array(z.object({ name: z.string(), description: z.string(), secret: z.boolean() })),
      setup: z.array(z.string()),
      patterns: z.array(z.object({ title: z.string(), language: z.string(), code: z.string() })),
      pitfalls: z.array(z.string()),
    })
  ),
})
type Enrichment = z.infer<typeof enrichmentSchema>["apis"][number]

function jsonError(status: number, error: string, code?: string, extra?: Record<string, unknown>) {
  return Response.json({ error, ...(code ? { code } : {}), ...extra }, { status })
}

/** An API the bundle may cover: a stack item, or a chat recommendation. */
type Candidate = {
  key: string
  name: string
  source: "catalog" | "web"
  catalogSlug: string | null
  logoUrl: string | null
  domain: string | null
  docsUrl: string
  pricing: string | null
  requirement: string | null
  installCommand: string | null
  installLanguage: string | null
}

// -----------------------------------------------------------------------------
// Install commands
// -----------------------------------------------------------------------------

const JS_INSTALL = /^(?:npm\s+(?:install|i|add)|pnpm\s+(?:add|install|i)|yarn\s+add|bun\s+(?:add|install|i))\s+(.+)$/
const PY_INSTALL = /^(?:pip3?\s+install|uv\s+(?:add|pip\s+install)|poetry\s+add)\s+(.+)$/

const JS_PREFIX: Record<string, string> = { npm: "npm install", pnpm: "pnpm add", yarn: "yarn add", bun: "bun add" }
const PY_PREFIX: Record<string, string> = { pip: "pip install", uv: "uv add", poetry: "poetry add" }

/**
 * The install line for the developer's language + package manager: the
 * catalog's (verified), else the recommendation's when it is for the same
 * language (rewritten for the chosen JS / Python manager), else null.
 */
function resolveInstall(candidate: Candidate, entry: CatalogEntry | null, context: ChatContext) {
  const language = context.language
  if (entry && language) {
    const command = catalogInstallCommand(entry, language, context.packageManager)
    if (command) return command
  }
  const command = candidate.installCommand?.trim()
  if (!command) return null
  if (!language) return command
  if (!candidate.installLanguage || normalizeLanguage(candidate.installLanguage) !== language) return null

  const pm = context.packageManager
  const js = command.match(JS_INSTALL)
  if (js && pm && JS_PREFIX[pm]) return `${JS_PREFIX[pm]} ${js[1]}`
  const py = command.match(PY_INSTALL)
  if (py && pm && PY_PREFIX[pm]) return `${PY_PREFIX[pm]} ${py[1]}`
  return command
}

// -----------------------------------------------------------------------------
// Model output cleanup
// -----------------------------------------------------------------------------

const ENV_NAME = /^[A-Z][A-Z0-9_]{1,63}$/

const clip = (text: string, max: number) => {
  const t = text.trim()
  return t.length > max ? `${t.slice(0, max - 1)}…` : t
}

function clean(e: Enrichment | undefined) {
  if (!e) return null
  const seen = new Set<string>()
  return {
    reason: e.reason?.trim() ? clip(e.reason, 240) : null,
    description: clip(e.description.replace(/\s+/g, " "), 400),
    envVars: e.envVars
      .map((v) => ({ ...v, name: v.name.trim() }))
      .filter((v) => ENV_NAME.test(v.name) && !seen.has(v.name) && seen.add(v.name))
      .slice(0, 8)
      .map((v) => ({ name: v.name, description: clip(v.description, 200), secret: v.secret })),
    setup: e.setup.map((s) => clip(s, 400)).filter(Boolean).slice(0, 6),
    patterns: e.patterns
      .filter((p) => p.code.trim())
      .slice(0, 3)
      .map((p) => ({ title: clip(p.title, 100), language: clip(p.language, 20), code: clip(p.code, 4000) })),
    pitfalls: e.pitfalls.map((p) => clip(p, 300)).filter(Boolean).slice(0, 5),
  }
}

/** Without enrichment: one conventional key var for APIs that need auth. */
function fallbackEnv(slug: string, authType: string | null) {
  if (authType === "None") return []
  const name = `${slug.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}_API_KEY`
  return [{ name, description: "API key from the provider dashboard", secret: true }]
}

// -----------------------------------------------------------------------------
// Route
// -----------------------------------------------------------------------------

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return jsonError(401, "Log in to use the AI Workspace.")

  const limited = await rateLimit("aiGenerate", user.id)
  if (!limited.ok) return tooManyRequests(limited.retryAfter)

  let body: z.infer<typeof bodySchema>
  try {
    body = bodySchema.parse(await request.json())
  } catch {
    return jsonError(400, "Invalid request.")
  }
  const context = withPackageManager(body.context)

  const emptyChat = () =>
    jsonError(400, "Describe your project in the chat first, then export your agent skills.", "EMPTY_CHAT")
  const session = await getSessionRow(body.chatId)
  if (!session) return emptyChat()
  const [messages, stack] = await Promise.all([getChatMessages(session.id), getStack(session.id)])
  if (!messages.some((m) => m.role === "assistant")) return emptyChat()
  if (stack.length > MAX_APIS) {
    return jsonError(400, `Skill bundles cover up to ${MAX_APIS} APIs. Remove a few from your stack first.`)
  }

  // Candidates: the stack, or (auto-pick) everything recommended in the chat.
  const autoPick = stack.length === 0
  const raw: Omit<Candidate, "key">[] = autoPick
    ? recommendedOptions(messages)
        .slice(-MAX_CANDIDATES)
        .map((o) => ({
          name: o.name,
          source: o.source,
          catalogSlug: o.slug,
          logoUrl: o.logoUrl,
          domain: o.domain ?? null,
          docsUrl: o.docsUrl,
          pricing: o.label ?? o.pricingSummary ?? o.tier,
          requirement: o.requirement,
          installCommand: o.install.command,
          installLanguage: o.install.language,
        }))
    : stack.map((item) => ({
        name: item.name,
        source: item.source,
        catalogSlug: item.slug,
        logoUrl: item.logoUrl,
        domain: item.domain,
        docsUrl: item.docsUrl,
        pricing: item.pricingNote ?? item.tier,
        requirement: null,
        installCommand: item.installCommand,
        installLanguage: item.installLanguage,
      }))
  if (!raw.length) {
    return jsonError(
      400,
      "No APIs to export yet. Ask for recommendations in the chat or add APIs to your Project Stack.",
      "EMPTY_STACK"
    )
  }
  const keys = uniqueSlugs(raw.map((c) => c.name))
  const candidates: Candidate[] = raw.map((c, i) => ({ ...c, key: keys[i] }))

  const plan = await getUserPlan()
  const consumed = await consumeAiMessage(plan, "agent_prompt")
  if (!consumed.ok) {
    if (consumed.unavailable) {
      return jsonError(503, "We couldn't check your usage right now. Try again in a moment.")
    }
    return jsonError(
      429,
      dailyLimitMessage(plan),
      isLimited(plan) ? "DAILY_LIMIT_REACHED" : "FAIR_USE_LIMIT",
      { resetAt: consumed.resetAt }
    )
  }

  // Verified facts per candidate.
  const [catalog, keyFacts] = await Promise.all([
    getCatalog(),
    getApiKeyFacts(candidates.flatMap((c) => (c.catalogSlug ? [c.catalogSlug] : []))),
  ])
  const facts = candidates.map((c) => {
    const entry = c.catalogSlug ? (catalog.find((e) => e.slug === c.catalogSlug) ?? null) : null
    const auth = c.catalogSlug ? keyFacts.get(c.catalogSlug) : undefined
    return {
      candidate: c,
      docsUrl: entry?.docsUrl ?? c.docsUrl,
      authType: auth?.authType ?? null,
      apiKeyUrl: auth?.apiKeyUrl ?? null,
      install: resolveInstall(c, entry, context),
      tooling: toolingFor(c.catalogSlug, c.domain),
    }
  })

  // One structured call for the guidance.
  const config = modelConfig(plan)
  const factLines = facts.map(
    (f) =>
      `- key "${f.candidate.key}": ${f.candidate.name}${f.candidate.requirement ? ` (for: ${f.candidate.requirement})` : ""} · ${f.candidate.pricing ?? "pricing unknown"} · docs: ${f.docsUrl}${f.authType ? ` · auth: ${f.authType}` : ""}${f.apiKeyUrl ? ` · key page: ${f.apiKeyUrl}` : ""} · install: ${f.install ?? "none verified (no SDK on file for this language)"}`
  )
  const prompt = [
    `# Developer constraints\n${describeContext(context)}`,
    autoPick
      ? `# Task\nThe developer's Project Stack is empty. Pick the stack: one API per functional requirement from these candidates.\n${factLines.join("\n")}`
      : `# Task\nWrite the guidance for exactly these ${facts.length} APIs from the developer's Project Stack.\n${factLines.join("\n")}`,
    ...(session.seedContext ? [`# Chat started from this API\n${session.seedContext}`] : []),
    `# Conversation\n${transcript(messages)}`,
    ...(facts.length > 6 && !autoPick
      ? ["Many APIs: keep each entry compact (at most 2 patterns of about 15 lines, 3 setup steps)."]
      : []),
  ].join("\n\n")
  const expected = autoPick ? Math.min(facts.length, 8) : facts.length
  const maxOutputTokens = Math.min(
    1_000 + TOKENS_PER_API * expected,
    config.paid ? MAX_TOKENS.paid : MAX_TOKENS.free
  )

  let enrichment: Map<string, Enrichment> | null = null
  try {
    const result = await generateText({
      model: config.model,
      instructions: SKILLS_EXPORT_SYSTEM,
      prompt,
      output: Output.object({ schema: enrichmentSchema }),
      maxOutputTokens,
      providerOptions: {
        anthropic: config.paid
          ? { thinking: { type: "adaptive" }, effort: "low", fallbacks: "default" }
          : { thinking: { type: "disabled" }, effort: "low" },
      },
      abortSignal: request.signal,
    })
    enrichment = new Map(result.output.apis.map((a) => [a.key.trim(), a]))
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 })
    console.error("[api/ai/export-skills] enrichment failed", error)
  }

  // Auto-pick keeps the model's picks; without them, the first option for
  // each requirement.
  let chosen = facts
  if (autoPick) {
    const picked = enrichment ? facts.filter((f) => enrichment!.has(f.candidate.key)) : []
    chosen = picked.length
      ? picked
      : facts.filter(
          (f, i) => facts.findIndex((g) => g.candidate.requirement === f.candidate.requirement) === i
        )
  }
  chosen = chosen.slice(0, MAX_APIS)

  const locked = isLimited(plan)
  const apis: BundleApi[] = chosen.map((f) => {
    const c = f.candidate
    const guide = clean(enrichment?.get(c.key))
    return {
      slug: c.key,
      name: c.name,
      source: c.source,
      catalogSlug: c.catalogSlug,
      logoUrl: c.logoUrl,
      domain: c.domain,
      docsUrl: f.docsUrl,
      apiKeyUrl: f.apiKeyUrl,
      authType: f.authType,
      install: f.install,
      reason: autoPick ? (guide?.reason ?? null) : null,
      description: guide?.description ?? "",
      envVars: guide?.envVars ?? fallbackEnv(c.key, f.authType),
      setup: guide?.setup ?? [],
      patterns: guide?.patterns ?? [],
      pitfalls: guide?.pitfalls ?? [],
      // MCP server & Agent Skills detection is a paid-plan feature.
      mcp: locked ? [] : (f.tooling?.mcp ?? []),
      skillRepos: locked ? [] : (f.tooling?.skills ?? []),
    }
  })

  const pm = packageManagerInfo(context.language, context.packageManager)
  const meta: BundleMeta = {
    language: context.language,
    languageLabel: languageLabel(context.language),
    packageManager: pm?.label ?? null,
    lockedMcp: locked ? chosen.filter((f) => f.tooling?.mcp.length).length : 0,
    generatedAt: new Date().toISOString(),
  }

  const response: ExportSkillsResponse = {
    apis,
    meta,
    autoPicked: autoPick,
    enriched: enrichment !== null,
    files: buildBundle(apis, meta, body.targetAgent),
  }
  return Response.json(response, { headers: { "Cache-Control": "no-store" } })
}

