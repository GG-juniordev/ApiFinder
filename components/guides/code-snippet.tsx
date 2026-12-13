import { CopyButton } from "@/components/api-detail/copy-button"
import { cn } from "@/lib/utils"

/**
 * A copyable file or command for the guides: filename bar + always-dark code
 * surface (same in both themes, like the API pages' snippets).
 */
export function CodeSnippet({
  file,
  code,
  className,
}: {
  /** Filename or label shown in the bar, e.g. ".cursor/mcp.json". */
  file: string
  code: string
  className?: string
}) {
  return (
    <figure
      className={cn(
        "overflow-hidden rounded-xl border border-slate-200/80 bg-zinc-950 dark:border-white/10",
        className
      )}
    >
      <figcaption className="flex h-10 items-center justify-between gap-3 border-b border-white/10 pr-1.5 pl-4">
        <span className="truncate font-display text-xs text-zinc-400">
          {file}
        </span>
        <CopyButton value={code} label={`Copy ${file}`} tone="onDark" />
      </figcaption>
      <pre className="overflow-x-auto p-4 font-display text-[12.5px] leading-relaxed text-zinc-100">
        <code>{code}</code>
      </pre>
    </figure>
  )
}
