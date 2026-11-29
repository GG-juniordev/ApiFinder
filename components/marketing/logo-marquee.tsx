import { ApiLogo } from "@/components/app/api-logo"
import { SHOWCASE_APIS } from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

/**
 * One quiet row of real catalog logos. The track holds two copies and slides
 * by exactly one (-50%), so the loop is seamless; it pauses on hover and
 * becomes a static, wrapped row for reduced motion.
 */
export function LogoMarquee() {
  const apis = SHOWCASE_APIS

  return (
    <section
      aria-label="APIs in the catalog"
      className="border-y border-zinc-800/80 py-10"
    >
      <p className="px-4 text-center text-sm text-zinc-500">
        Keys, docs and install snippets for the APIs you already use
      </p>
      <div className="group/marquee mt-8 flex overflow-hidden mask-[linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <ul className="flex w-max shrink-0 items-center gap-10 pr-10 group-hover/marquee:[animation-play-state:paused] motion-safe:animate-marquee motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6">
          {[...apis, ...apis].map((api, i) => (
            <li
              key={`${api.slug}-${i}`}
              aria-hidden={i >= apis.length || undefined}
              className={cn(
                "flex items-center gap-2.5 whitespace-nowrap",
                i >= apis.length && "motion-reduce:hidden"
              )}
            >
              <ApiLogo
                name={api.name}
                logoUrl={api.logoUrl}
                className="size-7"
              />
              <span className="text-[15px] font-medium text-zinc-400">
                {api.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
