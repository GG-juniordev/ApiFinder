"use client"

import { useEffect } from "react"

/**
 * Pins <body> to the light theme while a light-only surface is mounted
 * (marketing, the public catalog for visitors, auth). Popovers, menus and
 * sheets portal into <body>, outside the page's `force-light` wrapper, so
 * without this they'd follow the visitor's app theme (dark by default) and
 * open dark on a light page. Removed again on unmount (e.g. after sign-in).
 */
export function ForceLightBody() {
  useEffect(() => {
    document.body.classList.add("force-light")
    return () => document.body.classList.remove("force-light")
  }, [])
  return null
}
