import { Reveal } from "@/components/marketing/reveal"
import { cn } from "@/lib/utils"

type SectionHeadingProps = {
  /** Swiss-style section index, e.g. "01". */
  index: string
  eyebrow: string
  title: string
  description?: string
  align?: "left" | "center"
  className?: string
}

export function SectionHeading({
  index,
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: SectionHeadingProps) {
  return (
    <Reveal
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className
      )}
    >
      <p
        className={cn(
          "flex items-center gap-3 font-display text-xs font-medium tracking-wider text-zinc-400 uppercase",
          align === "center" && "justify-center"
        )}
      >
        <span className="text-sky-400">{index}</span>
        <span aria-hidden="true" className="h-px w-8 bg-zinc-700" />
        {eyebrow}
      </p>
      <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-balance text-zinc-50 sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-pretty text-zinc-400 sm:text-lg">
          {description}
        </p>
      )}
    </Reveal>
  )
}
