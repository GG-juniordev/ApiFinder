/**
 * Facts used by the Privacy Policy, Terms and cookie banner.
 *
 * TODO(before launch): replace the placeholders below with your legal
 * entity, a monitored contact address and the law that governs the Terms.
 */
export const LEGAL = {
  /** Legal name of the operator (e.g. "API Finder Ltd"). */
  company: "API Finder",
  product: "API Finder",
  /** Monitored inbox for privacy and legal requests. */
  contactEmail: "privacy@apifinder.app",
  /** Monitored inbox for billing questions and refund requests (Terms → Refunds). */
  billingEmail: "support@apifinder.app",
  /** Postal address of the operator, required by GDPR Art. 13. */
  address: "[Company address]",
  /** e.g. "the laws of Ireland" / "the laws of the State of Delaware". */
  governingLaw: "[the laws of your jurisdiction]",
  /** ISO date both documents last changed. */
  effectiveDate: "2026-12-02",
} as const

export function formatLegalDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  })
}
