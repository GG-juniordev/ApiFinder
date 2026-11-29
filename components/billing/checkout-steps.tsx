import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

const STEPS = ["Review", "Payment", "Done"] as const

/** Review (/checkout) → Payment (Stripe) → Done (/checkout/success). */
export function CheckoutSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol
      aria-label="Checkout progress"
      className="flex items-center gap-2 text-xs"
    >
      {STEPS.map((step, i) => {
        const index = i + 1
        const active = index === current
        const done = index < current
        return (
          <li key={step} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden="true" className="h-px w-4 bg-border sm:w-6" />
            )}
            <span
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex items-center gap-1.5",
                active ? "font-medium text-foreground" : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full text-[11px] tabular-nums",
                  active
                    ? "bg-sky-500 font-semibold text-zinc-950"
                    : done
                      ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                      : "border border-border"
                )}
              >
                {done ? (
                  <Check
                    aria-hidden="true"
                    className="size-3"
                    strokeWidth={3}
                  />
                ) : (
                  index
                )}
              </span>
              <span className="hidden sm:inline">{step}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
