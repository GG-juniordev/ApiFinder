"use client"

import { useFormStatus } from "react-dom"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

/** Form submit button that shows a spinner while its Server Action runs. */
export function SubmitButton({
  children,
  pendingLabel,
  className,
}: {
  children: React.ReactNode
  pendingLabel: string
  className?: string
}) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={cn("disabled:cursor-wait", className)}
    >
      {pending ? (
        <>
          <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  )
}
