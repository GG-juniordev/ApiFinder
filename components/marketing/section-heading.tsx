import { cn } from "@/lib/utils"

type SectionHeadingProps = {
  title: string
  description?: string
  align?: "left" | "center"
  className?: string
  /** id for the <h2>, so the section can reference it (aria-labelledby). */
  titleId?: string
}

/** Plain section title + one-line description. No eyebrows, no numbering. */
export function SectionHeading({
  title,
  description,
  align = "left",
  className,
  titleId,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className
      )}
    >
      <h2
        id={titleId}
        className="text-3xl font-semibold tracking-[-0.025em] text-balance text-zinc-50 sm:text-[2.5rem] sm:leading-[1.1]"
      >
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-pretty text-zinc-400 sm:text-lg">
          {description}
        </p>
      )}
    </div>
  )
}
