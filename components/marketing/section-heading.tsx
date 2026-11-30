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
        className="font-display text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.035em] text-balance text-slate-950 sm:text-[2.375rem] sm:leading-[1.1]"
      >
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-pretty text-slate-600 sm:text-lg">
          {description}
        </p>
      )}
    </div>
  )
}
