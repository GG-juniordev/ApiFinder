"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { toast } from "sonner"
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  FolderArchive,
  Layers,
  Loader2,
  Terminal,
  Trash2,
  Users,
} from "lucide-react"

import { WebApiLogo } from "@/components/ai/web-api-logo"
import { CopyButton } from "@/components/api-detail/copy-button"
import { ApiLogo } from "@/components/app/api-logo"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { TIER_LABELS } from "@/lib/ai/schemas"
import { combinedInstalls, estimatedMonthlyCost, usd } from "@/lib/ai/stack"
import type { StackItem } from "@/lib/ai/types"
import { marketingFonts } from "@/lib/marketing/fonts"
import { setProjectShared } from "@/lib/team/actions"
import { cn } from "@/lib/utils"

function StackRow({
  item,
  onRemove,
}: {
  item: StackItem
  onRemove: (id: string) => Promise<void>
}) {
  const [pending, startTransition] = useTransition()
  return (
    <li className="flex items-center gap-3 py-3">
      {item.source === "catalog" ? (
        <ApiLogo name={item.name} logoUrl={item.logoUrl} className="size-9" />
      ) : (
        <WebApiLogo name={item.name} domain={item.domain} className="size-9" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {item.slug ? (
            <Link
              href={`/api/${item.slug}`}
              className="truncate font-display text-sm font-semibold tracking-tight outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {item.name}
            </Link>
          ) : (
            <a
              href={item.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-w-0 items-center gap-0.5 font-display text-sm font-semibold tracking-tight outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <span className="truncate">{item.name}</span>
              <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
            </a>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {TIER_LABELS[item.tier]} ·{" "}
          {item.estMonthlyCostUsd === null
            ? "usage-based"
            : item.estMonthlyCostUsd === 0
              ? "free"
              : `~${usd.format(item.estMonthlyCostUsd)}/mo`}
          {item.source === "web" && " · external"}
        </p>
      </div>
      <button
        type="button"
        aria-label={`Remove ${item.name} from your stack`}
        disabled={pending}
        onClick={() => startTransition(() => onRemove(item.id))}
        className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        {pending ? (
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <Trash2 aria-hidden="true" className="size-4" />
        )}
      </button>
    </li>
  )
}

/**
 * Slide-over summary of the APIs collected in this project chat: combined
 * install commands per language and an estimated monthly cost.
 */
/** "Share with team" switch: the stack shows up on /team for teammates. */
function TeamShare({ team }: { team: TeamShareProps }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function toggle() {
    const next = !team.shared
    setError(null)
    team.onSharedChange(next)
    startTransition(async () => {
      const result = await setProjectShared(team.chatId, next)
      if (!result.ok) {
        team.onSharedChange(!next)
        setError(result.error)
        return
      }
      toast.success(
        next ? `Shared with ${team.name}.` : "No longer shared with your team."
      )
    })
  }

  return (
    <section className="mt-2 rounded-xl border bg-card p-3.5">
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
          <Users aria-hidden="true" className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p id="team-share-label" className="text-sm font-semibold">
            Share with team
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {team.shared ? (
              <>
                Visible to {team.name} on the{" "}
                <Link
                  href="/team"
                  className="font-medium text-sky-700 hover:underline dark:text-sky-300"
                >
                  Team page
                </Link>
              </>
            ) : (
              `Let ${team.name} see this stack`
            )}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={team.shared}
          aria-labelledby="team-share-label"
          disabled={pending}
          onClick={toggle}
          className={cn(
            "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60",
            team.shared
              ? "bg-sky-500"
              : "bg-muted ring-1 ring-border ring-inset"
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "inline-block size-4.5 rounded-full bg-white shadow-sm transition-transform duration-200",
              team.shared ? "translate-x-4.5" : "translate-x-0.75"
            )}
          />
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}
    </section>
  )
}

type TeamShareProps = {
  name: string
  chatId: string
  shared: boolean
  onSharedChange: (shared: boolean) => void
}

export function ProjectStackDrawer({
  open,
  onOpenChange,
  items,
  onRemove,
  onGenerateAgentPrompt,
  onDownloadSkills,
  team = null,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: StackItem[]
  onRemove: (id: string) => Promise<void>
  onGenerateAgentPrompt: () => void
  onDownloadSkills: () => void
  /** The user's team (null without a seat): shows the share switch. */
  team?: TeamShareProps | null
}) {
  const installs = combinedInstalls(items)
  const cost = estimatedMonthlyCost(items)
  const allCommands = installs.flatMap((g) => g.commands).join("\n")

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn(marketingFonts, "w-full gap-0 font-text sm:max-w-md")}
      >
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2 font-display text-base">
            <Layers aria-hidden="true" className="size-4 text-sky-500" />
            Project Stack
          </SheetTitle>
          <SheetDescription>
            {items.length === 0
              ? "APIs you add from recommendations collect here."
              : `${items.length} API${items.length === 1 ? "" : "s"} chosen for this project.`}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4">
          {/* Always available: with an empty stack the AI picks the APIs. */}
          <button
            type="button"
            onClick={onGenerateAgentPrompt}
            className="group mt-4 flex w-full items-center gap-3 rounded-xl bg-zinc-950 p-3.5 text-left text-zinc-100 ring-1 ring-white/10 transition-shadow outline-none hover:ring-sky-500/60 focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <Terminal aria-hidden="true" className="size-4.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">
                Generate Agent Prompt
              </span>
              <span className="block text-xs text-zinc-400">
                {items.length
                  ? `Setup prompt for Cursor or Claude Code with your ${items.length} API${items.length === 1 ? "" : "s"}`
                  : "No APIs yet? The AI picks the best stack from this chat"}
              </span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-400"
            />
          </button>

          {/* Also always available: an empty stack is auto-picked from the chat. */}
          <button
            type="button"
            onClick={onDownloadSkills}
            className="group mt-2 flex w-full items-center gap-3 rounded-xl border bg-card p-3.5 text-left transition-[border-color,box-shadow] outline-none hover:border-violet-500/50 hover:shadow-[0_8px_24px_-12px_rgb(139_92_246/0.45)] focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 ring-1 ring-violet-500/20 dark:text-violet-300">
              <FolderArchive aria-hidden="true" className="size-4.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">
                Download Agent Skills (.zip)
              </span>
              <span className="block text-xs text-muted-foreground">
                {items.length
                  ? `Claude Code skills · Cursor & Windsurf rules · MCP config for ${items.length} API${items.length === 1 ? "" : "s"}`
                  : "Auto-pick stack from chat & download skills"}
              </span>
            </span>
            <Download
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-y-0.5 group-hover:text-violet-500"
            />
          </button>

          {/* Only once there's something to share (the chat is saved by then). */}
          {team && (items.length > 0 || team.shared) && (
            <TeamShare team={team} />
          )}

          {items.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
                <Layers aria-hidden="true" className="size-5" />
              </span>
              <p className="mt-4 max-w-60 text-sm text-muted-foreground">
                Click{" "}
                <span className="font-medium text-foreground">
                  Add to Project Stack
                </span>{" "}
                on any recommended API to start building your stack.
              </p>
            </div>
          ) : (
            <>
              <section className="py-4">
                <h3 className="font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Estimated monthly cost
                </h3>
                <p className="mt-1 font-display text-2xl font-semibold tracking-tight">
                  {usd.format(cost.total)}
                  <span className="text-sm font-normal text-muted-foreground">
                    /mo
                  </span>
                </p>
                {cost.usageBased > 0 && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    + {cost.usageBased} usage-based API
                    {cost.usageBased === 1 ? "" : "s"} (pay as you go)
                  </p>
                )}
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Rough estimate for an early-stage production app. Check each
                  provider&apos;s pricing page.
                </p>
              </section>

              <section className="border-t py-2">
                <h3 className="pt-2 font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  APIs
                </h3>
                <ul className="divide-y">
                  {items.map((item) => (
                    <StackRow key={item.id} item={item} onRemove={onRemove} />
                  ))}
                </ul>
              </section>

              {installs.length > 0 && (
                <section className="border-t py-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Install everything
                    </h3>
                    <CopyButton
                      value={allCommands}
                      label="Copy all install commands"
                    />
                  </div>
                  <div className="mt-2 space-y-3">
                    {installs.map((group) => (
                      <div key={group.language}>
                        <p className="mb-1 text-xs font-medium">
                          {group.language}
                        </p>
                        <div className="rounded-lg bg-zinc-950 p-3 ring-1 ring-white/10">
                          {group.commands.map((command) => (
                            <code
                              key={command}
                              className="block font-display text-xs leading-relaxed break-all whitespace-pre-wrap text-zinc-100"
                            >
                              <span className="text-sky-400 select-none">
                                ${" "}
                              </span>
                              {command}
                            </code>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
