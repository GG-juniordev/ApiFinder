"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  AlertCircle,
  Braces,
  Check,
  Copy,
  Download,
  FileText,
  Folder,
  FolderArchive,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  RotateCcw,
  Sparkles,
} from "lucide-react"

import { CopyButton } from "@/components/api-detail/copy-button"
import { Modal } from "@/components/ui/modal"
import { budgetLabel, languageLabel, packageManagerInfo, type ChatContext } from "@/lib/ai/context"
import {
  BUNDLE_FILENAME,
  buildBundle,
  mcpFileFor,
  previewPaths,
  TARGET_AGENT_LABELS,
  TARGET_AGENTS,
  type BundleFile,
  type BundleFileKind,
  type ExportSkillsResponse,
  type TargetAgent,
} from "@/lib/ai/skills-bundle"
import { checkoutPath } from "@/lib/billing/plans"
import { cn } from "@/lib/utils"

// -----------------------------------------------------------------------------
// Generation state
// -----------------------------------------------------------------------------

export type SkillsBundleState = {
  status: "idle" | "loading" | "done" | "error"
  data: ExportSkillsResponse | null
  error: string | null
  /** Stack + context the bundle was built for (stale when they change). */
  signature: string | null
}

/** Builds the bundle via /api/ai/export-skills; kept while the dialog is closed. */
export function useSkillsBundle({
  chatId,
  onLimit,
  onGenerated,
}: {
  chatId: string
  onLimit: (resetAt: string | null) => void
  onGenerated: () => void
}) {
  const [state, setState] = useState<SkillsBundleState>({
    status: "idle",
    data: null,
    error: null,
    signature: null,
  })
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

  const generate = useCallback(
    async (context: ChatContext, signature: string): Promise<ExportSkillsResponse | null> => {
      controller.current?.abort()
      const abort = new AbortController()
      controller.current = abort
      setState((s) => ({ ...s, status: "loading", error: null }))

      try {
        const response = await fetch("/api/ai/export-skills", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // "all": switching agents in the dialog re-renders locally.
          body: JSON.stringify({ chatId, context, targetAgent: "all" }),
          signal: abort.signal,
        })
        const body = (await response.json().catch(() => null)) as
          | (ExportSkillsResponse & { error?: undefined })
          | { error?: string; code?: string; resetAt?: string | null }
          | null
        if (!response.ok || !body || !("apis" in body)) {
          const failure = body && !("apis" in body) ? body : null
          if (failure?.code === "DAILY_LIMIT_REACHED") onLimit(failure.resetAt ?? null)
          setState((s) => ({
            ...s,
            status: "error",
            error: failure?.error ?? "Couldn't build your skills bundle. Try again.",
          }))
          return null
        }
        setState({ status: "done", data: body, error: null, signature })
        onGenerated()
        return body
      } catch (error) {
        if (abort.signal.aborted) return null
        console.error(error)
        setState((s) => ({
          ...s,
          status: "error",
          error: "The connection dropped while building the bundle. Try again.",
        }))
        return null
      }
    },
    [chatId, onGenerated, onLimit]
  )

  return { state, generate }
}

/** Zips the files (locked ones excluded) and saves the archive. */
async function downloadZip(files: BundleFile[]) {
  const { default: JSZip } = await import("jszip")
  const zip = new JSZip()
  for (const file of files) if (!file.locked) zip.file(file.path, file.content)
  const blob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = BUNDLE_FILENAME
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// -----------------------------------------------------------------------------
// File tree
// -----------------------------------------------------------------------------

type TreeRow =
  | { type: "folder"; id: string; name: string; depth: number }
  | {
      type: "file"
      id: string
      name: string
      depth: number
      kind: BundleFileKind
      locked: boolean
      tentative: boolean
    }

/** Flattened, depth-indented rows; folders first, in first-seen order. */
function treeRows(
  entries: { path: string; kind: BundleFileKind; locked?: boolean; tentative?: boolean }[]
): TreeRow[] {
  type Node = { folders: Map<string, Node>; files: typeof entries }
  const root: Node = { folders: new Map(), files: [] }
  for (const entry of entries) {
    const parts = entry.path.split("/")
    let node = root
    for (const part of parts.slice(0, -1)) {
      if (!node.folders.has(part)) node.folders.set(part, { folders: new Map(), files: [] })
      node = node.folders.get(part)!
    }
    node.files.push(entry)
  }
  const rows: TreeRow[] = []
  const walk = (node: Node, depth: number, prefix: string) => {
    for (const [name, child] of node.folders) {
      const id = `${prefix}${name}/`
      rows.push({ type: "folder", id, name, depth })
      walk(child, depth + 1, id)
    }
    for (const file of node.files) {
      rows.push({
        type: "file",
        id: file.path,
        name: file.path.split("/").pop()!,
        depth,
        kind: file.kind,
        locked: Boolean(file.locked),
        tentative: Boolean(file.tentative),
      })
    }
  }
  walk(root, 0, "")
  return rows
}

const KIND_ICON: Record<BundleFileKind, typeof FileText> = {
  skill: Sparkles,
  rule: FileText,
  mcp: Braces,
  env: KeyRound,
  readme: FileText,
}

function FileTree({
  rows,
  selected,
  onSelect,
  interactive,
}: {
  rows: TreeRow[]
  selected: string | null
  onSelect: (path: string) => void
  interactive: boolean
}) {
  const reduceMotion = useReducedMotion()
  return (
    <ul aria-label="Files in the bundle" className="py-1.5 font-display text-[12px]">
      <AnimatePresence initial={false}>
        {rows.map((row) => {
          const indent = { paddingLeft: `${0.625 + row.depth * 0.875}rem` }
          const animation = reduceMotion
            ? {}
            : {
                layout: "position" as const,
                initial: { opacity: 0, x: -6 },
                animate: { opacity: 1, x: 0 },
                exit: { opacity: 0, x: -6 },
                transition: { duration: 0.16 },
              }
          if (row.type === "folder") {
            return (
              <motion.li
                key={row.id}
                {...animation}
                className="flex h-7 items-center gap-1.5 pr-2 text-muted-foreground"
                style={indent}
              >
                <Folder aria-hidden="true" className="size-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                <span className="truncate">{row.name}</span>
              </motion.li>
            )
          }
          const Icon = row.locked ? Lock : KIND_ICON[row.kind]
          const active = selected === row.id
          return (
            <motion.li key={row.id} {...animation}>
              <button
                type="button"
                disabled={!interactive}
                aria-current={active ? "true" : undefined}
                onClick={() => onSelect(row.id)}
                style={indent}
                className={cn(
                  "flex h-7 w-full items-center gap-1.5 pr-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-inset disabled:cursor-default",
                  active
                    ? "bg-sky-500/10 text-foreground"
                    : "text-foreground/85 enabled:hover:bg-muted",
                  row.tentative && "text-muted-foreground"
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-3.5 shrink-0",
                    row.locked
                      ? "text-muted-foreground"
                      : row.kind === "skill"
                        ? "text-violet-600 dark:text-violet-400"
                        : row.kind === "mcp"
                          ? "text-sky-600 dark:text-sky-400"
                          : row.kind === "env"
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-muted-foreground"
                  )}
                />
                <span className="min-w-0 flex-1 truncate">{row.name}</span>
                {row.locked && (
                  <span className="rounded bg-sky-500/15 px-1 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                    Pro
                  </span>
                )}
                {row.tentative && !row.locked && (
                  <span className="text-[10px] text-muted-foreground/80">if available</span>
                )}
              </button>
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}

// -----------------------------------------------------------------------------
// Dialog
// -----------------------------------------------------------------------------

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-full border bg-background px-2 text-xs text-muted-foreground">
      {children}
    </span>
  )
}

export function SkillsBundleDialog({
  open,
  onOpenChange,
  state,
  onGenerate,
  canGenerate,
  context,
  stackNames,
  signature,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  state: SkillsBundleState
  /** Starts a build (the parent checks usage limits); null when it didn't run. */
  onGenerate: () => Promise<ExportSkillsResponse | null>
  /** False until the chat has at least one AI reply. */
  canGenerate: boolean
  context: ChatContext
  /** Names of the APIs in the Project Stack (empty: the AI picks). */
  stackNames: string[]
  /** Current stack + context; a bundle built for another one is stale. */
  signature: string
}) {
  const [target, setTarget] = useState<TargetAgent>("all")
  const [selected, setSelected] = useState<string | null>(null)
  const [zipping, setZipping] = useState(false)
  const [copied, setCopied] = useState(false)
  const reduceMotion = useReducedMotion()

  const loading = state.status === "loading"
  const data = state.data
  const stale = Boolean(data && state.signature !== signature)
  const files = useMemo(
    () => (data ? buildBundle(data.apis, data.meta, target) : null),
    [data, target]
  )
  const rows = useMemo(
    () => treeRows(files ?? previewPaths(stackNames, target)),
    [files, stackNames, target]
  )

  // Keep a valid selection: the first skill/rule, else the README.
  const current = files?.find((f) => f.path === selected) ?? null
  const shown =
    current ??
    files?.find((f) => f.kind === "skill" || f.kind === "rule") ??
    files?.find((f) => f.kind === "readme") ??
    null

  const mcpFile = files ? mcpFileFor(files, target) : null
  const count = data ? data.apis.length : stackNames.length
  const autoPick = stackNames.length === 0

  async function zip(bundleFiles: BundleFile[]) {
    setZipping(true)
    try {
      await downloadZip(bundleFiles)
    } finally {
      setZipping(false)
    }
  }

  async function primary() {
    if (data && !stale && files) return zip(files)
    const result = await onGenerate()
    if (result) await zip(buildBundle(result.apis, result.meta, target))
  }

  async function copyMcp() {
    if (!mcpFile) return
    try {
      await navigator.clipboard.writeText(mcpFile.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const pm = packageManagerInfo(context.language, context.packageManager)
  const primaryLabel = loading
    ? autoPick
      ? "Picking your stack & building skills…"
      : `Building skills for ${count} API${count === 1 ? "" : "s"}…`
    : zipping
      ? "Zipping…"
      : data && !stale
        ? "Download .zip"
        : autoPick
          ? "Auto-pick stack & download skills"
          : "Generate & Download .zip"

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-3xl"
      icon={
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-violet-400 ring-1 ring-white/10">
          <FolderArchive aria-hidden="true" className="size-5" />
        </span>
      }
      title="Agent Skills bundle"
      description="Skills, rules and MCP config for every API in your stack. Unzip at your repo root."
      footer={
        <>
          {mcpFile && (
            <button
              type="button"
              onClick={copyMcp}
              title={`Copy ${mcpFile.path}`}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500 sm:mr-auto"
            >
              {copied ? (
                <Check aria-hidden="true" className="size-4 text-emerald-500" />
              ) : (
                <Copy aria-hidden="true" className="size-4" />
              )}
              {copied ? "Copied!" : (
                <>
                  Copy <code className="font-display text-[13px]">mcp.json</code>
                </>
              )}
            </button>
          )}
          {data && (
            <button
              type="button"
              onClick={() => void onGenerate()}
              disabled={loading || !canGenerate}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Regenerate
            </button>
          )}
          <button
            type="button"
            onClick={() => void primary()}
            disabled={loading || zipping || !canGenerate}
            aria-busy={loading || zipping}
            className="inline-flex h-9 min-w-52 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-4 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-popover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
          >
            {loading || zipping ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : autoPick && !data ? (
              <Sparkles aria-hidden="true" className="size-4" />
            ) : (
              <Download aria-hidden="true" className="size-4" />
            )}
            {primaryLabel}
          </button>
          <span role="status" aria-live="polite" className="sr-only">
            {loading ? primaryLabel : copied ? "MCP config copied to clipboard" : ""}
          </span>
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <Chip>{languageLabel(context.language) ?? "Any language"}</Chip>
        {pm && <Chip>{pm.label}</Chip>}
        <Chip>{budgetLabel(context.budget, true) ?? "Any budget"}</Chip>
        <Chip>
          {autoPick ? (
            <>
              <Sparkles aria-hidden="true" className="size-3 text-sky-500" />
              AI picks the best stack from this chat
            </>
          ) : (
            <>
              <Layers aria-hidden="true" className="size-3 text-sky-500" />
              {stackNames.length} API{stackNames.length === 1 ? "" : "s"} from your stack
            </>
          )}
        </Chip>
      </div>

      {!canGenerate ? (
        <div className="rounded-xl border border-dashed px-4 py-10 text-center">
          <p className="text-sm font-medium">Nothing to build from yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Describe your project in the chat first. Skills are built from your Project Stack, or
            from the APIs recommended in the conversation.
          </p>
        </div>
      ) : (
        <>
          <div
            role="radiogroup"
            aria-label="Target agent"
            className="mb-3 flex flex-wrap gap-1 rounded-xl border bg-muted/40 p-1"
          >
            {TARGET_AGENTS.map((agent) => {
              const active = target === agent
              return (
                <button
                  key={agent}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTarget(agent)}
                  className={cn(
                    "relative h-7 flex-1 rounded-lg px-3 text-xs font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="skills-target-pill"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-background shadow-xs ring-1 ring-border"
                      transition={
                        reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }
                      }
                    />
                  )}
                  <span className="relative">{TARGET_AGENT_LABELS[agent]}</span>
                </button>
              )
            })}
          </div>

          {state.status === "error" && state.error && (
            <p
              role="alert"
              className="mb-3 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm"
            >
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-destructive" />
              {state.error}
            </p>
          )}
          {data && stale && !loading && (
            <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
              Your stack or settings changed since this bundle was built. Regenerate to include them.
            </p>
          )}
          {data && !data.enriched && (
            <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
              AI guidance was unavailable, so this bundle has verified install, auth and docs info
              only. Regenerate to add usage patterns.
            </p>
          )}
          {data?.autoPicked && (
            <p className="mb-3 text-xs text-muted-foreground">
              <Sparkles aria-hidden="true" className="mr-1 inline size-3 text-sky-500" />
              Picked from this chat:{" "}
              <span className="text-foreground">{data.apis.map((a) => a.name).join(", ")}</span>
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
            <div className="max-h-56 overflow-y-auto rounded-xl border bg-card sm:max-h-[46svh]">
              <div className="flex h-9 items-center justify-between border-b px-3">
                <span className="font-display text-[11px] tracking-wide text-muted-foreground">
                  {BUNDLE_FILENAME}
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {files ? `${files.filter((f) => !f.locked).length} files` : "preview"}
                </span>
              </div>
              <FileTree
                rows={rows}
                selected={shown?.path ?? null}
                onSelect={setSelected}
                interactive={Boolean(files)}
              />
            </div>

            <div className="flex min-h-56 flex-col overflow-hidden rounded-xl bg-zinc-950 ring-1 ring-white/10 sm:max-h-[46svh]">
              <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-white/10 pr-1 pl-3.5">
                <span className="truncate font-display text-[11px] tracking-wide text-zinc-400">
                  {shown?.path ?? "Preview"}
                </span>
                {shown && !shown.locked && (
                  <CopyButton value={shown.content} label={`Copy ${shown.path}`} tone="onDark" />
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-auto px-4 py-3" aria-busy={loading}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={loading ? "loading" : (shown?.path ?? "empty")}
                    initial={reduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reduceMotion ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.12 }}
                  >
                    {loading ? (
                      <div className="space-y-2.5 py-1" aria-label="Building">
                        {[60, 88, 72, 50, 80, 66, 42].map((w, i) => (
                          <div
                            key={i}
                            className="h-3 animate-pulse rounded bg-white/10"
                            style={{ width: `${w}%`, animationDelay: `${i * 90}ms` }}
                          />
                        ))}
                      </div>
                    ) : shown?.locked ? (
                      <div className="flex flex-col items-center py-10 text-center">
                        <Lock aria-hidden="true" className="size-5 text-zinc-400" />
                        <p className="mt-3 max-w-64 text-sm text-zinc-300">
                          {data?.meta.lockedMcp} API{data?.meta.lockedMcp === 1 ? "" : "s"} in this
                          stack publish official MCP servers. Pro adds ready-to-use MCP configs.
                        </p>
                        <Link
                          href={checkoutPath("pro", "monthly")}
                          className="mt-4 inline-flex h-8 items-center rounded-md bg-sky-500 px-3 text-xs font-semibold text-zinc-950 outline-none hover:bg-sky-400 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                        >
                          Upgrade to Pro
                        </Link>
                      </div>
                    ) : shown ? (
                      <pre className="font-display text-[12px] leading-relaxed whitespace-pre-wrap break-words text-zinc-100">
                        {shown.content}
                      </pre>
                    ) : (
                      <p className="py-10 text-center text-sm text-zinc-400">
                        {autoPick
                          ? "The AI picks the best API for each requirement in this chat, then writes a skill for each."
                          : "Generate the bundle to preview every file before you download it."}
                      </p>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}
