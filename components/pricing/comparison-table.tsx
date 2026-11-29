import { Check, Minus } from "lucide-react"

import { SoonBadge } from "@/components/pricing/plan-features"
import { COMPARISON, PLANS, type ComparisonValue } from "@/lib/pricing"
import { cn } from "@/lib/utils"

function Cell({ value }: { value: ComparisonValue }) {
  if (value === true) {
    return (
      <>
        <Check aria-hidden="true" className="mx-auto size-4 text-sky-500" />
        <span className="sr-only">Included</span>
      </>
    )
  }
  if (value === false) {
    return (
      <>
        <Minus
          aria-hidden="true"
          className="mx-auto size-4 text-muted-foreground/50"
        />
        <span className="sr-only">Not included</span>
      </>
    )
  }
  if (typeof value === "object") return <SoonBadge />
  return <span className="text-sm font-medium tabular-nums">{value}</span>
}

/** Short column labels for the stacked phone layout. */
const SHORT_NAME: Record<string, string> = {
  explorer: "Explorer",
  pro: "Pro",
  team: "Team",
}

/**
 * Plan-by-plan feature checklist: a table from md up; below that, each
 * feature stacks its label above the three plan values (no sideways scroll).
 */
export function ComparisonTable() {
  return (
    <section aria-labelledby="compare-heading" className="mt-24">
      <h2
        id="compare-heading"
        className="text-center font-display text-2xl font-semibold tracking-tight sm:text-3xl"
      >
        Compare plans
      </h2>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        Everything included in each plan, side by side.
      </p>

      {/* Phones: stacked rows, plan names repeated per group */}
      <div className="mt-8 space-y-6 md:hidden">
        {COMPARISON.map((section) => (
          <section
            key={section.group}
            aria-label={section.group}
            className="overflow-hidden rounded-2xl border border-border bg-card"
          >
            <div className="grid grid-cols-3 border-b border-border bg-muted/40">
              <p className="col-span-3 px-4 pt-3 text-xs font-semibold text-foreground">
                {section.group}
              </p>
              {PLANS.map((plan) => (
                <p
                  key={plan.id}
                  aria-hidden="true"
                  className={cn(
                    "px-2 pt-1.5 pb-2.5 text-center text-[11px] font-medium text-muted-foreground",
                    plan.highlighted && "text-sky-600 dark:text-sky-400"
                  )}
                >
                  {SHORT_NAME[plan.id]}
                </p>
              ))}
            </div>
            <ul className="divide-y divide-border">
              {section.rows.map((row) => (
                <li key={row.label} className="px-4 py-3">
                  <p className="text-sm">{row.label}</p>
                  <dl className="mt-2.5 grid grid-cols-3 items-center gap-2 text-center">
                    {row.values.map((value, i) => (
                      <div
                        key={PLANS[i].id}
                        className={cn(
                          "flex min-h-8 items-center justify-center rounded-md px-1 text-xs",
                          PLANS[i].highlighted && "bg-sky-500/[0.06]"
                        )}
                      >
                        <dt className="sr-only">{PLANS[i].name}</dt>
                        <dd className="[&_.text-sm]:text-xs">
                          <Cell value={value} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* md and up: full table (`relative` keeps sr-only labels inside the scroller) */}
      <div className="relative mt-10 hidden overflow-x-auto rounded-2xl border border-border bg-card md:block">
        <table className="w-full min-w-[620px] border-separate border-spacing-0 text-left text-sm [&_tbody:last-of-type_tr:last-child>*]:border-b-0">
          <caption className="sr-only">
            Feature comparison between plans
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="w-[40%] border-b border-border px-5 py-4 font-medium text-muted-foreground"
              >
                Features
              </th>
              {PLANS.map((plan) => (
                <th
                  key={plan.id}
                  scope="col"
                  className={cn(
                    "border-b border-border px-4 py-4 text-center font-display text-sm font-semibold",
                    plan.highlighted &&
                      "bg-sky-500/[0.06] text-sky-600 dark:text-sky-400"
                  )}
                >
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          {COMPARISON.map((section) => (
            <tbody key={section.group}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={PLANS.length + 1}
                  className="border-b border-border px-5 pt-7 pb-2.5 font-display text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
                >
                  {section.group}
                </th>
              </tr>
              {section.rows.map((row) => (
                <tr key={row.label} className="group/row">
                  <th
                    scope="row"
                    className="border-b border-border px-5 py-3.5 font-normal group-hover/row:bg-muted/50"
                  >
                    {row.label}
                  </th>
                  {row.values.map((value, i) => (
                    <td
                      key={PLANS[i].id}
                      className={cn(
                        "border-b border-border px-4 py-3.5 text-center group-hover/row:bg-muted/50",
                        PLANS[i].highlighted && "bg-sky-500/[0.04]"
                      )}
                    >
                      <Cell value={value} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  )
}
