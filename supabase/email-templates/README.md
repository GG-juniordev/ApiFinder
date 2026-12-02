# Supabase Auth email templates

Branded HTML for the auth emails Supabase sends. Each file is a complete, email-safe document styled with the site's palette and wordmark. The layout is built with tables, and the light design is written inline so it works in every client.

## Light and dark mode

The emails follow the device theme where the email client allows it:

| Client | Result |
| --- | --- |
| Apple Mail (macOS, iOS), Outlook for Mac and iOS | Switches to the site's dark palette automatically (`prefers-color-scheme`) |
| Outlook.com, new Outlook for Windows | Dark palette via Outlook's own dark-mode selectors |
| Gmail (web and apps), Outlook for Windows (classic) | Shows the light design. Gmail's apps recolor it themselves in dark mode, since Gmail doesn't support custom dark styles |

How it works:

- The light design is inline and is the default.
- A small `<style>` block in `<head>` adds `af-*` classes that override it with `!important` only in dark mode.
- If you edit colors, change both the inline style and the matching dark rule.

## Paste into Supabase

Go to **Supabase Dashboard → Authentication → Emails → Templates**. For each row, open the template, set the subject, replace the **Message body** with the whole file, then click **Save**.

| File | Supabase template | Subject |
| --- | --- | --- |
| `confirm-signup.html` | **Confirm signup** | `Confirm your API Finder account` |
| `reset-password.html` | **Reset Password** | `Reset your API Finder password` |
| `magic-link.html` | **Magic Link** | `Your API Finder sign-in link` |
| `change-email.html` | **Change Email Address** | `Confirm your new email address on API Finder` |
| `invite-user.html` | **Invite user** | `You've been invited to API Finder` |
| `reauthentication.html` | **Reauthentication** | `Your API Finder verification code` |

Together these cover all six standard Supabase auth templates. The app currently sends only **Confirm signup** and **Reset Password**. The others are branded so nothing ever goes out in Supabase's default design.

## Security notifications

These live in `security/`. They're alerts Supabase sends **after** something sensitive changes on an account. They have no confirmation link. Each one shows what changed, then "Wasn't you?" with a **Reset password** button that goes to `{{ .SiteURL }}/forgot-password`.

Supabase only sends a notification once it's **turned on** for the project. Find them on the same **Email Templates** page, enable each one you want, then paste the file and subject.

| File | Supabase notification | Subject |
| --- | --- | --- |
| `security/password-changed.html` | **Password changed** | `Your API Finder password was changed` |
| `security/email-changed.html` | **Email address changed** | `Your API Finder email address was changed` |
| `security/phone-changed.html` | **Phone number changed** | `Your API Finder phone number was changed` |
| `security/identity-linked.html` | **Sign-in method linked** | `A sign-in method was linked to your API Finder account` |
| `security/identity-unlinked.html` | **Sign-in method removed** | `A sign-in method was removed from your API Finder account` |
| `security/mfa-factor-enrolled.html` | **Verification method added** | `A verification method was added to your API Finder account` |
| `security/mfa-factor-unenrolled.html` | **Verification method removed** | `A verification method was removed from your API Finder account` |

Which ones matter for the app today:

- **Password changed:** yes. The app has forgot/reset password.
- **Sign-in method linked:** yes. Signing in with Google or GitHub using an address that already has an account links that provider.
- **The others:** the app has no phone sign-in, MFA, or "change email" or "unlink provider" settings yet. Turning them on does no harm, and they're ready for when those features exist.

**Variables:** `{{ .OldEmail }}` (Email address changed), `{{ .OldPhone }}` and `{{ .Phone }}` (Phone number changed), `{{ .Provider }}` (sign-in method; Supabase passes a provider id such as `google` or `github`), and `{{ .FactorType }}` (verification method, e.g. `totp` or `phone`). `{{ .Email }}` is in all of them.

> In **Email address changed**, `{{ .Email }}` is labeled the new address and `{{ .OldEmail }}` the previous one. Supabase's docs describe `{{ .Email }}` only loosely, so confirm the two lines appear the right way round on your first real change.

## Before you send real email

- **Site URL.** The logo (`{{ .SiteURL }}/favicon.png`) and the footer links use **Authentication → URL Configuration → Site URL**. Set it to the production URL (e.g. `https://apifinder.app`). With `localhost`, the logo won't load in anyone's inbox.
- **Link expiry.** The copy says links expire in **1 hour**. That's Supabase's default email OTP expiry (**Authentication → Providers → Email → Email OTP Expiration**, 3600 seconds). Change the text in the link-based templates if you change that setting.
- **Custom SMTP (done: Resend).** Send from an address on your verified domain (e.g. `API Finder <no-reply@apifinder.app>`). Check that the domain shows **Verified** in Resend (SPF and DKIM records), and add a DMARC record so the emails don't land in spam.

## Variables used

| Variable | Used for |
| --- | --- |
| `{{ .ConfirmationURL }}` | The button and the fallback link (every template except Reauthentication) |
| `{{ .Token }}` | The one-time code (Reauthentication only; it sends a code, not a link). Its length follows your Supabase OTP settings |
| `{{ .Email }}` | The recipient's address (all templates; the current address in Change Email Address) |
| `{{ .NewEmail }}` | The new address (Change Email Address only) |
| `{{ .SiteURL }}` | Logo image, footer links |

The logo image has empty alt text on purpose: the "API Finder" wordmark sits right next to it as real text. So when an inbox blocks images, the name doesn't appear twice.

`{{ .ConfirmationURL }}` uses Supabase's verify endpoint, which redirects to `/auth/callback` (the PKCE code exchange). That flow needs the link to be opened in the **same browser** that requested it. If users often confirm on another device, use a token-hash link instead. The app already handles it at `/auth/confirm`:

```
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/explore
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password
```

Replace both `{{ .ConfirmationURL }}` occurrences in a template (the button `href` and the fallback link) with the matching URL.

## Keeping them in code (optional)

With the Supabase CLI, you can point `supabase/config.toml` at these files instead of pasting them. The CLI applies this to local development; for hosted projects, run `supabase config push`.

```toml
[auth.email.template.confirmation]
subject = "Confirm your API Finder account"
content_path = "./supabase/email-templates/confirm-signup.html"

[auth.email.template.recovery]
subject = "Reset your API Finder password"
content_path = "./supabase/email-templates/reset-password.html"

[auth.email.template.magic_link]
subject = "Your API Finder sign-in link"
content_path = "./supabase/email-templates/magic-link.html"

[auth.email.template.email_change]
subject = "Confirm your new email address on API Finder"
content_path = "./supabase/email-templates/change-email.html"

[auth.email.template.invite]
subject = "You've been invited to API Finder"
content_path = "./supabase/email-templates/invite-user.html"

[auth.email.template.reauthentication]
subject = "Your API Finder verification code"
content_path = "./supabase/email-templates/reauthentication.html"

# Security notifications: same pattern, under [auth.email.notification.*]
[auth.email.notification.password_changed]
enabled = true
subject = "Your API Finder password was changed"
content_path = "./supabase/email-templates/security/password-changed.html"

[auth.email.notification.email_changed]
enabled = true
subject = "Your API Finder email address was changed"
content_path = "./supabase/email-templates/security/email-changed.html"

[auth.email.notification.phone_changed]
enabled = true
subject = "Your API Finder phone number was changed"
content_path = "./supabase/email-templates/security/phone-changed.html"

[auth.email.notification.identity_linked]
enabled = true
subject = "A sign-in method was linked to your API Finder account"
content_path = "./supabase/email-templates/security/identity-linked.html"

[auth.email.notification.identity_unlinked]
enabled = true
subject = "A sign-in method was removed from your API Finder account"
content_path = "./supabase/email-templates/security/identity-unlinked.html"

[auth.email.notification.mfa_factor_enrolled]
enabled = true
subject = "A verification method was added to your API Finder account"
content_path = "./supabase/email-templates/security/mfa-factor-enrolled.html"

[auth.email.notification.mfa_factor_unenrolled]
enabled = true
subject = "A verification method was removed from your API Finder account"
content_path = "./supabase/email-templates/security/mfa-factor-unenrolled.html"
```

## Design tokens

These are the site's Tailwind v4 colors as hex, because email clients don't support `oklch()`.

| Role | Light | Dark | Site tokens (light / dark) |
| --- | --- | --- | --- |
| Page background | `#f8fafc` | `#09090b` | `slate-50` / `zinc-950` |
| Card | `#ffffff` | `#18181b` | white / `zinc-900` |
| Hairline border | `#e8edf3` | `#27272a` | `slate-200/80` on white / `zinc-800` |
| Heading | `#020618` | `#fafafa` | `slate-950` / `zinc-50` |
| Body text | `#45556c` | `#9f9fa9` | `slate-600` / `zinc-400` |
| Muted text | `#62748e` | `#71717b` | `slate-500` / `zinc-500` |
| Primary button | `#00a6f4`, text `#020618` | same | `sky-500`, `slate-950` |
| Links | `#0069a8` | `#74d4ff` | `sky-700` / `sky-300` |

- **Fonts:** headings and the wordmark use the site's JetBrains Mono, and body text uses IBM Plex Sans. Each has system fallbacks for clients that don't have them installed.
- **Corners:** 16px on the card and 8px on the button, matching the site's cards and buttons. Outlook shows square corners, which is expected.
