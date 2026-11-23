"use client"

import { useEffect, useRef } from "react"

/**
 * After a failed submit, move keyboard focus to the first invalid field so
 * the error is noticed and easy to fix.
 */
export function useFocusFirstError(state: unknown) {
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
      ?.focus()
  }, [state])

  return formRef
}
