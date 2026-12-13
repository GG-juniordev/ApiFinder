"use client"

import { useEffect } from "react"
import Script from "next/script"

import { clearAnalyticsCookies, useConsent } from "@/lib/consent"

/**
 * Google Analytics 4, strictly opt-in. Nothing from Google is requested
 * until the visitor turns on Analytics in the cookie banner: before a choice
 * (and during SSR/hydration) this renders nothing. Ads signals are always
 * denied.
 *
 * Withdrawing consent ("Cookie preferences" → Analytics off) takes effect
 * immediately, in this tab and others: GA's opt-out flag is set, consent is
 * updated to denied and the `_ga` / `_ga_*` cookies are deleted.
 *
 * Unset NEXT_PUBLIC_GA_MEASUREMENT_ID (e.g. local dev) = GA fully off.
 */

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || null

type GtagWindow = {
  gtag?: (...args: unknown[]) => void
} & Record<string, unknown>

export function GoogleAnalytics() {
  const consent = useConsent()
  const granted = consent?.analytics === true

  useEffect(() => {
    if (!GA_ID || consent === undefined) return
    const w = window as unknown as GtagWindow
    if (granted) {
      // Consent given (again) after the script already ran in this session.
      w[`ga-disable-${GA_ID}`] = false
      w.gtag?.("consent", "update", { analytics_storage: "granted" })
    } else {
      w[`ga-disable-${GA_ID}`] = true
      w.gtag?.("consent", "update", { analytics_storage: "denied" })
      clearAnalyticsCookies()
    }
  }, [consent, granted])

  if (!GA_ID || !granted) return null

  const id = JSON.stringify(GA_ID)
  return (
    <>
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;window["ga-disable-"+${id}]=false;gtag("consent","default",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});gtag("js",new Date());gtag("config",${id});`}
      </Script>
      <Script
        id="ga4-gtag"
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`}
        strategy="afterInteractive"
      />
    </>
  )
}
