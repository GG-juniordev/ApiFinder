"use client"

import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

/**
 * "⌘" on Apple platforms, "Ctrl" elsewhere. Renders "⌘" on the server and
 * switches after hydration without a mismatch warning.
 */
export function useModifierKey() {
  return useSyncExternalStore(
    subscribe,
    () => (/mac|iphone|ipad/i.test(navigator.platform) ? "⌘" : "Ctrl"),
    () => "⌘"
  )
}
