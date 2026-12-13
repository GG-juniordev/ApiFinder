import { Resend } from "resend"

/**
 * Transactional email via Resend (server only: reads RESEND_API_KEY).
 *
 * Never throws: a missing key (local dev) or a Resend failure is logged and
 * reported as `{ sent: false }`, so callers can treat email as best-effort
 * and never roll back the work that triggered it.
 */

export const DEFAULT_FROM_EMAIL = "API Finder <notifications@apifinder.app>"

export type EmailMessage = {
  to: string
  subject: string
  html: string
  text: string
  /**
   * Resend drops a repeat send with the same key (24h window): a second,
   * provider-side guard against duplicate notifications.
   */
  idempotencyKey?: string
}

export type SendResult = { sent: true; id: string | null } | { sent: false; error: string }

let client: Resend | null | undefined

function getClient(): Resend | null {
  if (client === undefined) {
    const key = process.env.RESEND_API_KEY?.trim()
    client = key ? new Resend(key) : null
  }
  return client
}

export async function sendEmail(message: EmailMessage): Promise<SendResult> {
  const resend = getClient()
  if (!resend) {
    console.warn(`[email] RESEND_API_KEY is not set; skipped "${message.subject}".`)
    return { sent: false, error: "RESEND_API_KEY is not set." }
  }

  try {
    const { data, error } = await resend.emails.send(
      {
        from: process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      },
      message.idempotencyKey ? { idempotencyKey: message.idempotencyKey } : undefined
    )
    if (error) {
      console.error(`[email] Resend rejected "${message.subject}":`, error)
      return { sent: false, error: error.message }
    }
    return { sent: true, id: data?.id ?? null }
  } catch (err) {
    console.error(`[email] Couldn't send "${message.subject}":`, err)
    return { sent: false, error: err instanceof Error ? err.message : "Unknown error" }
  }
}
