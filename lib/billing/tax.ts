import { headers } from "next/headers"

/**
 * Tax ESTIMATE for the checkout summary.
 *
 * Prices are tax-exclusive and Stripe Managed Payments (merchant of record)
 * calculates the exact tax on its checkout page from the buyer's address.
 * Before that we can only estimate from the visitor's country (Vercel's IP
 * geolocation header), using the standard VAT/GST rate that applies to
 * digital services sold to consumers. The UI always labels it an estimate.
 *
 * Countries whose tax depends on the state/province (US, Canada) or that
 * aren't listed get no estimate ("calculated at payment").
 *
 * Standard rates as of late 2026; review when rates change.
 */

type TaxRate = { rate: number; name: "VAT" | "GST"; country: string }

const RATES: Record<string, TaxRate> = {
  // European Union (VAT on electronically supplied services, B2C)
  AT: { rate: 20, name: "VAT", country: "Austria" },
  BE: { rate: 21, name: "VAT", country: "Belgium" },
  BG: { rate: 20, name: "VAT", country: "Bulgaria" },
  HR: { rate: 25, name: "VAT", country: "Croatia" },
  CY: { rate: 19, name: "VAT", country: "Cyprus" },
  CZ: { rate: 21, name: "VAT", country: "Czechia" },
  DK: { rate: 25, name: "VAT", country: "Denmark" },
  EE: { rate: 24, name: "VAT", country: "Estonia" },
  FI: { rate: 25.5, name: "VAT", country: "Finland" },
  FR: { rate: 20, name: "VAT", country: "France" },
  DE: { rate: 19, name: "VAT", country: "Germany" },
  GR: { rate: 24, name: "VAT", country: "Greece" },
  HU: { rate: 27, name: "VAT", country: "Hungary" },
  IE: { rate: 23, name: "VAT", country: "Ireland" },
  IT: { rate: 22, name: "VAT", country: "Italy" },
  LV: { rate: 21, name: "VAT", country: "Latvia" },
  LT: { rate: 21, name: "VAT", country: "Lithuania" },
  LU: { rate: 17, name: "VAT", country: "Luxembourg" },
  MT: { rate: 18, name: "VAT", country: "Malta" },
  NL: { rate: 21, name: "VAT", country: "the Netherlands" },
  PL: { rate: 23, name: "VAT", country: "Poland" },
  PT: { rate: 23, name: "VAT", country: "Portugal" },
  RO: { rate: 21, name: "VAT", country: "Romania" },
  SK: { rate: 23, name: "VAT", country: "Slovakia" },
  SI: { rate: 22, name: "VAT", country: "Slovenia" },
  ES: { rate: 21, name: "VAT", country: "Spain" },
  SE: { rate: 25, name: "VAT", country: "Sweden" },
  // Rest of Europe
  GB: { rate: 20, name: "VAT", country: "the UK" },
  NO: { rate: 25, name: "VAT", country: "Norway" },
  CH: { rate: 8.1, name: "VAT", country: "Switzerland" },
  IS: { rate: 24, name: "VAT", country: "Iceland" },
  // Asia-Pacific
  AU: { rate: 10, name: "GST", country: "Australia" },
  NZ: { rate: 15, name: "GST", country: "New Zealand" },
  SG: { rate: 9, name: "GST", country: "Singapore" },
  IN: { rate: 18, name: "GST", country: "India" },
  JP: { rate: 10, name: "VAT", country: "Japan" },
  KR: { rate: 10, name: "VAT", country: "South Korea" },
}

export type TaxEstimate =
  | {
      kind: "estimate"
      /** e.g. 22 */
      rate: number
      name: "VAT" | "GST"
      country: string
      /** Estimated tax in whole cents. */
      taxCents: number
      totalCents: number
    }
  /** No reliable estimate (US/CA state taxes, unknown or undetected country). */
  | { kind: "unknown" }

/** ISO country of the visitor from Vercel's geolocation header (null locally). */
export async function visitorCountry(): Promise<string | null> {
  const country = (await headers()).get("x-vercel-ip-country")
  return country && /^[A-Z]{2}$/.test(country) ? country : null
}

/** Estimated tax on a tax-exclusive amount (cents) for a country. */
export function estimateTax(
  amountCents: number,
  country: string | null
): TaxEstimate {
  const entry = country ? RATES[country.toUpperCase()] : undefined
  if (!entry) return { kind: "unknown" }
  const taxCents = Math.round((amountCents * entry.rate) / 100)
  return {
    kind: "estimate",
    rate: entry.rate,
    name: entry.name,
    country: entry.country,
    taxCents,
    totalCents: amountCents + taxCents,
  }
}
