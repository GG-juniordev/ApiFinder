import { cn } from "@/lib/utils"

export type Language = {
  name: string
  /** Tailwind background class for the color dot (language brand color). */
  dot: string
}

/** Languages the AI workspace generates integration code for. */
export const languages: Language[] = [
  { name: "Python", dot: "bg-[#3776AB]" },
  { name: "TypeScript", dot: "bg-[#3178C6]" },
  { name: "Go", dot: "bg-[#00ADD8]" },
  { name: "Rust", dot: "bg-[#B7410E]" },
  { name: "Java", dot: "bg-[#E76F00]" },
  { name: "C++", dot: "bg-[#00599C]" },
  { name: "C#", dot: "bg-[#68217A]" },
  { name: "Kotlin", dot: "bg-[#7F52FF]" },
  { name: "Swift", dot: "bg-[#F05138]" },
  { name: "Ruby", dot: "bg-[#CC342D]" },
  { name: "PHP", dot: "bg-[#777BB4]" },
]

type LanguageBadgesProps = {
  /** How many languages to show before the "+N more" chip. */
  limit?: number
  /** Name of a language to highlight as the active one. */
  active?: string
  className?: string
}

/** Row of small language chips with brand-colored dots. */
export function LanguageBadges({
  limit = languages.length,
  active,
  className,
}: LanguageBadgesProps) {
  const shown = languages.slice(0, limit)
  const remaining = languages.length - shown.length

  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map((language) => (
        <li
          key={language.name}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-display text-[11px] font-medium",
            language.name === active
              ? "border-sky-500/40 bg-sky-500/10 text-sky-300"
              : "border-zinc-800 bg-zinc-950 text-zinc-300"
          )}
        >
          <span
            aria-hidden="true"
            className={cn("size-1.5 rounded-full", language.dot)}
          />
          {language.name}
        </li>
      ))}
      {remaining > 0 && (
        <li className="inline-flex items-center rounded-md border border-dashed border-zinc-700 px-2 py-1 font-display text-[11px] text-zinc-400">
          +{remaining} more
        </li>
      )}
    </ul>
  )
}
