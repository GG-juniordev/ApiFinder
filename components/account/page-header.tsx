import type { ReactNode } from "react"

/** Title block shared by the account pages (dashboard, saved, submit, settings). */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 pt-8 pb-6 sm:flex-row sm:items-end sm:justify-between sm:pt-10 sm:pb-8">
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-2 flex flex-wrap items-center gap-2 font-display text-xs text-muted-foreground">
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-pretty text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/** Container width + gutters for the account pages. */
export function PageContainer({
  children,
  className = "max-w-6xl",
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={`mx-auto w-full px-4 pb-24 sm:px-6 ${className}`}>{children}</div>
}
