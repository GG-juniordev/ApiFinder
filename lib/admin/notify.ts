import type { SupabaseClient } from "@supabase/supabase-js"

import { sendEmail } from "@/lib/email/send"
import { approvedEmail, rejectedEmail } from "@/lib/email/templates/submission-review"

/**
 * Emails a submitter the outcome of their API submission. Server only (needs
 * the service-role client to read the submitter's address from Supabase
 * Auth). Best-effort: returns whether an email went out and never throws, so
 * a mail problem can't undo the review itself.
 */

export type SubmissionReview =
  | { outcome: "approved"; slug: string }
  | { outcome: "rejected"; reason?: string | null }

export async function notifySubmissionReviewed(
  db: SupabaseClient,
  submission: { id: string; userId: string | null; apiName: string },
  review: SubmissionReview
): Promise<boolean> {
  try {
    if (!submission.userId) {
      console.warn(`[email] Submission ${submission.id} has no submitter; no review email sent.`)
      return false
    }
    const { data, error } = await db.auth.admin.getUserById(submission.userId)
    const to = data?.user?.email
    if (error || !to) {
      console.warn(
        `[email] No email address for the submitter of ${submission.id}; no review email sent.`,
        error?.message ?? ""
      )
      return false
    }

    const email =
      review.outcome === "approved"
        ? approvedEmail({ apiName: submission.apiName, slug: review.slug })
        : rejectedEmail({ apiName: submission.apiName, reason: review.reason })

    const result = await sendEmail({
      to,
      ...email,
      idempotencyKey: `submission-review/${submission.id}/${review.outcome}`,
    })
    return result.sent
  } catch (err) {
    console.error(`[email] Review email for submission ${submission.id} failed:`, err)
    return false
  }
}
