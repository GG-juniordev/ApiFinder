"use client"

import { Layers } from "lucide-react"

import {
  RecommendationCard,
  RecommendationCardSkeleton,
  type AddToStack,
  type PartialOption,
  type RemoveFromStack,
} from "@/components/ai/recommendation-card"
import type { ChatUIMessage } from "@/lib/ai/schemas"
import { cn } from "@/lib/utils"

type RecommendPart = Extract<
  ChatUIMessage["parts"][number],
  { type: "tool-recommendApis" }
>

const GRID_COLS = ["", "md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3"]

/**
 * One requirement ("Payments") with its tiered options, rendered from the
 * recommendApis tool part as it streams: skeletons first, then the model's
 * input, then the server-verified output (catalog badge, real logo/docs).
 */
export function RecommendationSet({
  part,
  isInStack,
  onAdd,
  onRemove,
}: {
  part: RecommendPart
  isInStack: (name: string) => boolean
  onAdd: AddToStack
  onRemove: RemoveFromStack
}) {
  // A rejected set (e.g. not 2 free + 1 best value on a $0 budget) goes back
  // to the model, which sends a corrected set as a new call: hide this one.
  if (part.state === "output-error") return null

  const ready = part.state === "output-available"
  const requirement = ready ? part.output.requirement : part.input?.requirement
  const options: PartialOption[] = ready
    ? part.output.options
    : ((part.input?.options ?? []).filter(Boolean) as PartialOption[])
  const columns = Math.max(1, Math.min(3, options.length || 3))
  // One highlighted pick per set: the first "Best Value" (freemium) option.
  const highlightedIndex = options.findIndex(
    (option) => option.tier === "freemium"
  )

  return (
    <section className="my-4" aria-label={requirement ?? "API recommendations"}>
      <h3 className="mb-2.5 flex items-center gap-2 font-display text-sm font-semibold tracking-tight">
        <span className="flex size-6 items-center justify-center rounded-md bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-300">
          <Layers aria-hidden="true" className="size-3.5" />
        </span>
        {requirement ?? (
          <span className="h-4 w-32 animate-pulse rounded bg-muted" />
        )}
      </h3>
      {/* Cards are subgrids of this grid (see RecommendationCard): no row
          gap here, each card row carries its own spacing. */}
      <div
        className={cn(
          "grid",
          options.length === 0 ? "gap-3" : "gap-x-3",
          GRID_COLS[columns]
        )}
      >
        {options.length === 0
          ? [0, 1, 2].map((i) => <RecommendationCardSkeleton key={i} />)
          : options.map((option, i) => (
              <RecommendationCard
                key={`${option.tier ?? i}-${i}`}
                option={option}
                ready={ready}
                highlighted={i === highlightedIndex}
                inStack={!!option.name && isInStack(option.name)}
                onAdd={onAdd}
                onRemove={onRemove}
              />
            ))}
      </div>
    </section>
  )
}
