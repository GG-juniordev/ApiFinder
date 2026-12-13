import { renderEmailHtml, renderEmailText, singleLine, type EmailContent } from "@/lib/email/layout"
import { absoluteUrl } from "@/lib/site"

/** Emails sent to a submitter when an admin approves or rejects their API. */

export type RenderedEmail = { subject: string; html: string; text: string }

const FOOTNOTE =
  "You're receiving this because you submitted an API to API Finder with this address."

function render(subject: string, content: EmailContent): RenderedEmail {
  return { subject, html: renderEmailHtml(content), text: renderEmailText(content) }
}

export function approvedEmail({ apiName, slug }: { apiName: string; slug: string }): RenderedEmail {
  const name = singleLine(apiName) || "your API"
  const url = absoluteUrl(`/api/${encodeURIComponent(slug)}`)
  return render(`Your API "${name}" is now live on API Finder`, {
    preheader: `${name} has been approved and added to the API Finder directory.`,
    heading: `${name} is live`,
    paragraphs: [
      `Thanks for submitting ${name} to API Finder. We've reviewed it, approved it and added it to the directory, so developers can now find it, compare it and add it to their stacks.`,
      "Share the listing with your users, or send us a note if anything in it needs a tweak.",
    ],
    cta: { label: "View your listing", href: url },
    footnote: FOOTNOTE,
  })
}

const GENERIC_REASON =
  "Common reasons include incomplete or hard-to-find documentation, an API key or sign-up link that doesn't work, or an API that falls outside the directory's current criteria."

export function rejectedEmail({
  apiName,
  reason,
}: {
  apiName: string
  /** The reviewer's message for the submitter, if they wrote one. */
  reason?: string | null
}): RenderedEmail {
  const name = singleLine(apiName) || "your API"
  const note = reason?.trim()
  return render(`Update on your API submission: ${name}`, {
    preheader: `An update on your submission of ${name} to API Finder.`,
    heading: "Update on your submission",
    paragraphs: [
      `Thanks for submitting ${name} to API Finder. After reviewing it, we weren't able to add it to the directory at this time.`,
      note ? "Here's a note from our review team:" : GENERIC_REASON,
    ],
    callout: note ? { label: "Reviewer's note", body: note } : undefined,
    closing: [
      "You're very welcome to refine the details and submit it again. We review every submission.",
    ],
    cta: { label: "Refine and resubmit", href: absoluteUrl("/submit") },
    footnote: FOOTNOTE,
  })
}
