"use client"

import { Bookmark, BookmarkCheck } from "lucide-react"

import { useSaveApi } from "@/hooks/use-save-api"
import { cn } from "@/lib/utils"

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
})

/** Save toggle with the live save count (optimistic). */
export function SaveButton({
  apiId,
  apiName,
  initiallySaved,
  initialSaves,
}: {
  apiId: string
  apiName: string
  initiallySaved: boolean
  initialSaves: number
}) {
  const { saved, saves, error, pending, toggleSave } = useSaveApi({
    apiId,
    initiallySaved,
    initialSaves,
  })

  return (
    <div className="relative flex">
      <button
        type="button"
        onClick={toggleSave}
        disabled={pending}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${apiName} from saved` : `Save ${apiName}`}
        className={cn(
          "inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border pr-1.5 pl-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-wait",
          saved
            ? "border-sky-500/40 bg-sky-500/10 text-sky-800 hover:bg-sky-500/15 dark:text-sky-200"
            : "border-border bg-background text-foreground hover:bg-muted"
        )}
      >
        {saved ? (
          <BookmarkCheck aria-hidden="true" className="size-4" />
        ) : (
          <Bookmark aria-hidden="true" className="size-4" />
        )}
        {saved ? "Saved" : "Save"}
        <span
          title={`${saves.toLocaleString("en")} saves`}
          className={cn(
            "rounded-md px-1.5 py-0.5 font-display text-[11px] tabular-nums",
            saved ? "bg-sky-500/15" : "bg-muted text-muted-foreground"
          )}
        >
          {compact.format(saves)}
          <span className="sr-only"> saves</span>
        </span>
      </button>
      {error && (
        <p
          role="alert"
          className="absolute top-full right-0 mt-1.5 w-max max-w-64 text-xs text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  )
}
