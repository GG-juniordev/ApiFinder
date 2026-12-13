import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/site"

/**
 * Shared layout for app-sent transactional emails. Same look as the
 * Supabase auth templates (supabase/email-templates): table layout, light
 * design inline (Gmail, Outlook), `af-*` classes that switch to the site's
 * dark palette where the client supports it. Text-only wordmark, so there
 * are no remote images to block.
 *
 * Every string passed in is plain text and is escaped here: never pass HTML.
 */

const SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** One line, no control characters, capped: safe for subjects and headings. */
export function singleLine(value: string, max = 80): string {
  const clean = value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim()
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

export type EmailContent = {
  /** Inbox preview text. */
  preheader: string
  heading: string
  /** Body paragraphs (plain text). */
  paragraphs: string[]
  /** Optional boxed note, e.g. a reviewer's message. Line breaks are kept. */
  callout?: { label: string; body: string }
  /** Paragraphs after the callout. */
  closing?: string[]
  cta?: { label: string; href: string }
  /** Small print under the card. */
  footnote: string
}

export function renderEmailHtml(content: EmailContent): string {
  const e = escapeHtml
  const toParagraphs = (items: string[], firstMargin: string) =>
    items
      .map(
        (p, i) =>
          `<p class="af-body" style="margin:${i === 0 ? firstMargin : "14px"} 0 0; font-family:${SANS}; font-size:15px; line-height:24px; color:#45556c;">${e(p)}</p>`
      )
      .join("\n              ")
  const paragraphs = toParagraphs(content.paragraphs, "16px")
  const closing = toParagraphs(content.closing ?? [], content.callout ? "24px" : "14px")

  const callout = content.callout
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0;">
                <tr>
                  <td class="af-code" style="padding:14px 16px; background-color:#f8fafc; border:1px solid #e8edf3; border-left:3px solid #00a6f4; border-radius:8px;" bgcolor="#f8fafc">
                    <p class="af-muted" style="margin:0; font-family:${SANS}; font-size:12px; line-height:18px; font-weight:600; letter-spacing:0.02em; text-transform:uppercase; color:#62748e;">${e(content.callout.label)}</p>
                    <p class="af-heading" style="margin:6px 0 0; font-family:${SANS}; font-size:14px; line-height:22px; color:#020618; white-space:pre-line; word-break:break-word; overflow-wrap:anywhere;">${e(content.callout.body)}</p>
                  </td>
                </tr>
              </table>`
    : ""

  const cta = content.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;">
                <tr>
                  <td align="center" bgcolor="#00a6f4" style="border-radius:8px; background-color:#00a6f4; mso-padding-alt:12px 22px;">
                    <a href="${e(content.cta.href)}" target="_blank" style="display:inline-block; padding:12px 22px; font-family:${SANS}; font-size:15px; line-height:20px; font-weight:600; color:#020618; text-decoration:none; border-radius:8px;">${e(content.cta.label)}</a>
                  </td>
                </tr>
              </table>
              <p class="af-muted" style="margin:20px 0 0; font-family:${SANS}; font-size:13px; line-height:20px; color:#62748e; word-break:break-all; overflow-wrap:anywhere;">Or open <a href="${e(content.cta.href)}" target="_blank" class="af-link" style="color:#0069a8; text-decoration:none;">${e(content.cta.href.replace(/^https?:\/\//, ""))}</a></p>`
    : ""

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>${e(content.heading)}</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
  <style>
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
    @media (prefers-color-scheme: dark) {
      .af-page { background-color: #09090b !important; }
      .af-card { background-color: #18181b !important; border-color: #27272a !important; }
      .af-heading { color: #fafafa !important; }
      .af-body { color: #9f9fa9 !important; }
      .af-muted { color: #71717b !important; }
      .af-faint { color: #52525c !important; }
      .af-border { border-color: #27272a !important; }
      .af-code { background-color: #09090b !important; border-color: #27272a !important; border-left-color: #00a6f4 !important; }
      .af-link { color: #74d4ff !important; }
    }
    [data-ogsb] .af-page { background-color: #09090b !important; }
    [data-ogsb] .af-card { background-color: #18181b !important; border-color: #27272a !important; }
    [data-ogsb] .af-code { background-color: #09090b !important; }
    [data-ogsc] .af-heading { color: #fafafa !important; }
    [data-ogsc] .af-body { color: #9f9fa9 !important; }
    [data-ogsc] .af-muted { color: #71717b !important; }
    [data-ogsc] .af-faint { color: #52525c !important; }
    [data-ogsc] .af-link { color: #74d4ff !important; }
  </style>
</head>
<body class="af-page" style="margin:0; padding:0; width:100%; background-color:#f8fafc; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; word-spacing:normal;">
  <div style="display:none; max-height:0; max-width:0; overflow:hidden; opacity:0; mso-hide:all; font-size:1px; line-height:1px; color:#f8fafc;">${e(content.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>

  <table class="af-page" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; background-color:#f8fafc;" bgcolor="#f8fafc">
    <tr>
      <td align="center" style="padding:40px 16px 48px;">
        <!--[if mso]><table role="presentation" width="520" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; max-width:520px; margin:0 auto;">
          <tr>
            <td style="padding:0 4px 20px;">
              <a class="af-heading" href="${e(SITE_URL)}" target="_blank" style="text-decoration:none; font-family:${MONO}; font-size:15px; line-height:20px; font-weight:600; letter-spacing:-0.01em; color:#020618;"><span style="color:#00a6f4;">&#9670;</span>&nbsp; ${e(SITE_NAME)}</a>
            </td>
          </tr>

          <tr>
            <td class="af-card" style="background-color:#ffffff; border:1px solid #e8edf3; border-radius:16px; padding:36px 32px 32px;" bgcolor="#ffffff">
              <h1 class="af-heading" style="margin:0; font-family:${SANS}; font-size:22px; line-height:30px; font-weight:600; letter-spacing:-0.02em; color:#020618;">${e(content.heading)}</h1>
              ${paragraphs}
              ${callout}
              ${closing}
              ${cta}
            </td>
          </tr>

          <tr>
            <td class="af-muted" style="padding:24px 12px 0; font-family:${SANS}; font-size:12px; line-height:19px; color:#62748e; text-align:center;">
              ${e(content.footnote)}
              <br><br>
              <a href="${e(SITE_URL)}" target="_blank" class="af-body" style="color:#45556c; text-decoration:underline;">${e(SITE_NAME)}</a>
              &nbsp;&middot;&nbsp;
              <a href="${e(absoluteUrl("/privacy"))}" target="_blank" class="af-body" style="color:#45556c; text-decoration:underline;">Privacy</a>
              &nbsp;&middot;&nbsp;
              <a href="${e(absoluteUrl("/terms"))}" target="_blank" class="af-body" style="color:#45556c; text-decoration:underline;">Terms</a>
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`
}

/** Plain-text twin of `renderEmailHtml`, for clients that don't render HTML. */
export function renderEmailText(content: EmailContent): string {
  const lines = [content.heading, "", ...content.paragraphs.flatMap((p) => [p, ""])]
  if (content.callout) lines.push(`${content.callout.label}:`, content.callout.body, "")
  for (const p of content.closing ?? []) lines.push(p, "")
  if (content.cta) lines.push(`${content.cta.label}: ${content.cta.href}`, "")
  lines.push("--", content.footnote, `${SITE_NAME} · ${SITE_URL}`)
  return lines.join("\n")
}
