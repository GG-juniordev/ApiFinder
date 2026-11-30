import { ApiLogo } from "@/components/app/api-logo"
import { CATALOG_SIZE_LABEL, SHOWCASE_APIS } from "@/lib/marketing/showcase"
import { cn } from "@/lib/utils"

/**
 * One quiet row of real catalog logos. The track holds two copies and slides
 * by exactly one (-50%), so the loop is seamless. Logos sit in grayscale and
 * take their color on hover; the row pauses on hover and becomes a static,
 * wrapped row for reduced motion.
 */
export function LogoMarquee() {
  const apis = SHOWCASE_APIS

  return (
    <section aria-label="APIs in the catalog" className="border-y border-slate-200/80 bg-slate-50/70 py-10">
      <p className="px-4 text-center text-sm text-slate-500">
        Keys, docs and install snippets for {CATALOG_SIZE_LABEL} APIs, including the ones you
        already use
      </p>
      <div className="group/marquee mt-7 flex overflow-hidden mask-[linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
        <ul className="flex w-max shrink-0 items-center gap-11 pr-11 group-hover/marquee:[animation-play-state:paused] motion-safe:animate-marquee motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6">
          {[...apis, ...apis].map((api, i) => (
            <li
              key={`${api.slug}-${i}`}
              aria-hidden={i >= apis.length || undefined}
              className={cn(
                "group/logo flex items-center gap-2.5 whitespace-nowrap",
                i >= apis.length && "motion-reduce:hidden"
              )}
            >
              <ApiLogo
                name={api.name}
                logoUrl={api.logoUrl}
                className="size-7 opacity-70 grayscale transition-[filter,opacity] duration-300 group-hover/logo:opacity-100 group-hover/logo:grayscale-0"
              />
              <span className="text-[15px] font-medium text-slate-500 transition-colors duration-300 group-hover/logo:text-slate-900">
                {api.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
