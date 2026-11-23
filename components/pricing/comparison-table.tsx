import { Check, Minus } from "lucide-react"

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
  return <span className="text-sm font-medium">{value}</span>
}

/** Plan-by-plan feature checklist. Scrolls horizontally on small screens. */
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

      {/* `relative` keeps the absolutely positioned sr-only labels inside the scroller. */}
      <div className="relative mt-10 overflow-x-auto rounded-2xl border border-border">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Feature comparison between plans
          </caption>
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th
                scope="col"
                className="w-[46%] px-5 py-4 font-medium text-muted-foreground"
              >
                Features
              </th>
              {PLANS.map((plan) => (
                <th
                  key={plan.id}
                  scope="col"
                  className={cn(
                    "px-4 py-4 text-center font-display text-sm font-semibold",
                    plan.highlighted && "text-sky-600 dark:text-sky-400"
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
                  className="border-b border-border px-5 pt-6 pb-2 font-display text-xs font-semibold tracking-wider text-muted-foreground uppercase"
                >
                  {section.group}
                </th>
              </tr>
              {section.rows.map((row) => (
                <tr
                  key={row.label}
                  className="border-b border-border last:border-b-0 hover:bg-muted/30"
                >
                  <th scope="row" className="px-5 py-3.5 font-normal">
                    {row.label}
                  </th>
                  {row.values.map((value, i) => (
                    <td
                      key={PLANS[i].id}
                      className={cn(
                        "px-4 py-3.5 text-center",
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
