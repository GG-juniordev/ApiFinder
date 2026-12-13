import type { Metadata } from "next"
import Link from "next/link"

import {
  LegalDocument,
  type LegalSection,
} from "@/components/legal/legal-document"
import { LEGAL } from "@/lib/legal"
import { shareMetadata } from "@/lib/site"

const TITLE = "Privacy Policy"
const DESCRIPTION =
  "What API Finder collects, why, who processes it (Supabase, Anthropic, Vercel, Stripe, Resend, Upstash, Google Analytics), which cookies we use and how to access, export or delete your data under the GDPR."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMetadata({ path: "/privacy", title: TITLE, description: DESCRIPTION }),
}

const processors = [
  {
    name: "Supabase",
    role: "Authentication and database hosting: your account, profile, saved APIs, project chats and submissions.",
  },
  {
    name: "Anthropic",
    role: "Claude AI models. The messages you send in the AI workspace, and the API context we attach, are sent to Anthropic to generate replies. When the AI searches the web for an answer, the search runs through Anthropic's web search tool. Anthropic doesn't use API inputs to train its models by default.",
  },
  {
    name: "Vercel",
    role: "Application hosting and content delivery. Vercel processes request data such as IP addresses and server logs. Vercel Web Analytics gives us aggregated page-view and performance statistics: it sets no cookies, stores nothing on your device and doesn't track you across sites.",
  },
  {
    name: "Stripe",
    role: "Sells Pro and Team subscriptions as merchant of record (Stripe Managed Payments): Stripe processes your payment, billing address and tax details as an independent controller under its own privacy policy, and calculates and collects sales tax and VAT. We never see or store your card details; we receive your subscription status, plan and billing period.",
  },
  {
    name: "Resend",
    role: "Sends our emails to your email address: account emails (sign-up confirmation, password reset, security notices) and notifications about APIs you submit (approved or not approved).",
  },
  {
    name: "Upstash",
    role: "Short-lived request counters (keyed by account ID or IP address) that protect the service from abuse. They expire automatically within 24 hours.",
  },
  {
    name: "Google Analytics 4",
    role: "Only if you opt in to analytics cookies. Google Analytics receives pseudonymous usage data (pages viewed, device and browser type, approximate location derived from your IP address) to help us understand how API Finder is used. Google signals and ad personalization are turned off.",
  },
  {
    name: "Google and GitHub",
    role: "Only if you choose to sign in with them. They share your name, email address and avatar with us.",
  },
]

const cookies = [
  {
    name: "sb-<project>-auth-token",
    provider: "API Finder (Supabase Auth)",
    purpose:
      "Keeps you signed in. Large sessions are split into numbered parts (.0, .1…).",
    duration: "400 days, renewed while you use the site; removed when you sign out",
    type: "Essential",
  },
  {
    name: "sb-<project>-auth-token-code-verifier",
    provider: "API Finder (Supabase Auth)",
    purpose: "Secures sign-in with Google or GitHub, and email links.",
    duration: "Until sign-in completes",
    type: "Essential",
  },
  {
    name: "af_consent",
    provider: "API Finder",
    purpose: "Remembers your cookie choice.",
    duration: "1 year",
    type: "Essential",
  },
  {
    name: "af_welcome",
    provider: "API Finder",
    purpose: "Shows the welcome message once after you sign in.",
    duration: "2 minutes",
    type: "Essential",
  },
  {
    name: "_ga",
    provider: "Google Analytics 4",
    purpose: "Distinguishes visitors with a random ID.",
    duration: "2 years",
    type: "Analytics (opt-in)",
  },
  {
    name: "_ga_<container-id>",
    provider: "Google Analytics 4",
    purpose: "Keeps the current session's state.",
    duration: "2 years",
    type: "Analytics (opt-in)",
  },
]

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    content: (
      <>
        <p>
          {LEGAL.company} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) operates{" "}
          {LEGAL.product}, an API directory with an AI workspace that helps
          developers choose and integrate APIs. We are the data controller for
          the personal data described in this policy.
        </p>
        <p>
          Contact:{" "}
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> ·{" "}
          {LEGAL.address}
        </p>
      </>
    ),
  },
  {
    id: "data-we-collect",
    title: "Data we collect",
    content: (
      <>
        <h3>Account data</h3>
        <ul>
          <li>
            Your <strong>email address</strong> and authentication details,
            managed by Supabase Auth. Passwords are stored hashed, and we never
            see them.
          </li>
          <li>
            If you sign in with Google or GitHub, the{" "}
            <strong>name, email and avatar</strong> those providers share.
          </li>
          <li>
            Your <strong>profile</strong>: display name, username, avatar and
            default language, package manager and budget.
          </li>
        </ul>
        <h3>What you create</h3>
        <ul>
          <li>
            <strong>Saved APIs</strong> (favorites). When you save an API that
            another user submitted, they get an in-app notification that
            &ldquo;a developer&rdquo; saved it. It never says who you are.
          </li>
          <li>
            <strong>AI project chats</strong>: your messages, the AI&apos;s
            replies, project stacks and any generated agent setup prompts.
          </li>
          <li>
            <strong>API submissions</strong>: name, description, URLs, logo and
            listing details you provide.
          </li>
        </ul>
        <h3>Usage and billing</h3>
        <ul>
          <li>
            <strong>AI usage events</strong> (timestamp and type) so we can
            enforce plan limits.
          </li>
          <li>
            <strong>Billing records</strong> for paid plans: Stripe customer and
            subscription IDs, plan, billing cycle and renewal dates.
          </li>
          <li>
            Standard <strong>server logs</strong> (IP address, browser, pages
            requested), kept for up to 30 days for security and debugging.
          </li>
          <li>
            <strong>Rate-limit counters</strong> (account ID or IP address and a
            request count) that expire within 24 hours.
          </li>
        </ul>
        <h3>Analytics</h3>
        <ul>
          <li>
            <strong>Vercel Web Analytics</strong>: aggregated page views,
            referrers, country, device type and page performance. It sets no
            cookies and doesn&apos;t identify you or follow you across sites.
          </li>
          <li>
            <strong>Google Analytics 4</strong>, only if you opt in: pages
            viewed and interactions, linked to a random identifier stored in
            the <code>_ga</code> cookies.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "how-we-use-it",
    title: "How we use it and why",
    content: (
      <ul>
        <li>
          <strong>To provide the service</strong>: accounts, the directory, your
          saved APIs and the AI workspace. Legal basis: performance of our
          contract with you (GDPR Art. 6(1)(b)).
        </li>
        <li>
          <strong>To bill paid plans</strong> and keep tax records. Legal basis:
          contract and legal obligation (Art. 6(1)(b), (c)).
        </li>
        <li>
          <strong>To keep API Finder secure</strong>, enforce fair-use limits
          and prevent abuse. Legal basis: legitimate interests (Art. 6(1)(f)).
        </li>
        <li>
          <strong>Cookieless, aggregated statistics</strong> (Vercel Web
          Analytics) to see which pages are used and keep the site fast. Legal
          basis: legitimate interests (Art. 6(1)(f)). Nothing is stored on or
          read from your device.
        </li>
        <li>
          <strong>Google Analytics</strong>, only if you opt in through the
          cookie banner. Legal basis: consent (Art. 6(1)(a)), which you can
          withdraw at any time.
        </li>
      </ul>
    ),
  },
  {
    id: "processors",
    title: "Third-party processors",
    content: (
      <>
        <p>
          We share personal data only with the service providers below. Each
          one processes it for us under a data processing agreement, except
          Stripe, which acts as an independent controller when it sells our
          subscriptions as merchant of record.
        </p>
        <ul>
          {processors.map((p) => (
            <li key={p.name}>
              <strong>{p.name}</strong>: {p.role}
            </li>
          ))}
        </ul>
        <p>
          Logos in the AI workspace and on the Submit page may be loaded from
          Simple Icons (<code>cdn.simpleicons.org</code>) or Google&apos;s
          favicon service, which receive your IP address and browser details
          like any web request. The public directory serves its logos from our
          own servers.
        </p>
        <p>We do not sell your personal data or share it for advertising.</p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    content: (
      <>
        <p>
          These are all the cookies API Finder sets. Essential cookies are
          always on because the service can&apos;t work without them. Analytics
          cookies are <strong>blocked until you opt in</strong>: the Google
          Analytics script isn&apos;t even loaded before you do.
        </p>
        <div className="legal-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Cookie</th>
                <th scope="col">Provider</th>
                <th scope="col">Purpose</th>
                <th scope="col">Duration</th>
                <th scope="col">Type</th>
              </tr>
            </thead>
            <tbody>
              {cookies.map((c) => (
                <tr key={c.name}>
                  <td>
                    <code>{c.name}</code>
                  </td>
                  <td>{c.provider}</td>
                  <td>{c.purpose}</td>
                  <td>{c.duration}</td>
                  <td>{c.type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul>
          <li>
            <strong>Vercel Web Analytics is cookieless</strong>. It sets no
            cookies, stores nothing in your browser, doesn&apos;t track you
            across sites, and only gives us aggregated page-view and
            performance numbers. That&apos;s why it isn&apos;t a choice in the
            cookie banner.
          </li>
          <li>
            <strong>Security and rate limiting</strong> run on our servers
            (Upstash counters keyed by account ID or IP address) and set no
            cookies.
          </li>
          <li>
            <strong>Preferences in your browser</strong> (local storage, never
            sent to us): your theme, the AI sidebar state, your last-used
            quick-start tab and package manager, which chats you were already
            asked about sharing, and a copy of your cookie choice. Clear them
            with your browser&apos;s site data settings.
          </li>
        </ul>
        <p>
          You can change your choice at any time with &ldquo;Cookie
          preferences&rdquo; in the site footer. Turning analytics off takes
          effect immediately: Google Analytics stops collecting and its{" "}
          <code>_ga</code> cookies are deleted.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep data",
    content: (
      <ul>
        <li>
          Account data, saved APIs and project chats: until you delete them or
          your account.
        </li>
        <li>
          AI usage events: until you delete your account. We use them only to
          enforce plan limits.
        </li>
        <li>
          Billing records: as long as tax and accounting law requires (typically
          up to 10 years). Stripe keeps its own records.
        </li>
        <li>
          Approved API submissions stay listed in the directory. You can ask us
          to remove a listing you submitted.
        </li>
        <li>
          Google Analytics data (only if you opted in): deleted automatically
          after 14 months. Vercel Web Analytics keeps only aggregated
          statistics.
        </li>
      </ul>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights (GDPR)",
    content: (
      <>
        <p>
          If you are in the EEA, the UK or another region with similar laws, you
          have the right to:
        </p>
        <ul>
          <li>
            <strong>Access and rectification</strong>: view and edit your
            profile and defaults in <Link href="/settings">Settings</Link>.
          </li>
          <li>
            <strong>Erasure</strong>: delete your account and everything it owns
            (chats, saved APIs, profile) in{" "}
            <Link href="/settings?tab=account">
              Settings → Appearance &amp; account
            </Link>
            . Deletion is immediate and permanent.
          </li>
          <li>
            <strong>Portability</strong>: ask us for an export of your data and
            we&apos;ll send it in a machine-readable format within 30 days.
          </li>
          <li>
            <strong>Objection and restriction</strong> of processing based on
            legitimate interests.
          </li>
          <li>
            <strong>Withdrawal of consent</strong> for analytics cookies, at
            any time, with &ldquo;Cookie preferences&rdquo; in the site footer.
          </li>
          <li>
            <strong>Complaint</strong> to your local data protection authority.
          </li>
        </ul>
        <p>
          For any request you can&apos;t make in Settings, email{" "}
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
        </p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "International transfers",
    content: (
      <p>
        Some of our processors are based in, or store data in, the United
        States. Where personal data leaves the EEA or the UK, we rely on the
        EU–US Data Privacy Framework or Standard Contractual Clauses to protect
        it.
      </p>
    ),
  },
  {
    id: "security",
    title: "Security",
    content: (
      <p>
        Data is encrypted in transit (TLS) and at rest by our hosting providers.
        Row-level security ensures each account can read only its own rows, and
        billing data can be written only by our server. No system is perfectly
        secure. If a breach affects you, we&apos;ll notify you as the law
        requires.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    content: (
      <p>
        API Finder is not directed at children under 16, and we do not knowingly
        collect their data. If you think a child has given us personal data,
        contact us and we&apos;ll delete it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    content: (
      <p>
        We&apos;ll update the date at the top when this policy changes. For
        material changes we&apos;ll notify signed-in users by email or in the
        app before they take effect.
      </p>
    ),
  },
]

export default function PrivacyPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Privacy Policy"
      intro={
        <p>
          This policy explains what personal data API Finder collects, why we
          collect it, who processes it and the choices you have. In short: we
          collect only what we need to run the product, we never sell your data,
          and you can delete your account at any time.
        </p>
      }
      sections={sections}
      related={{ href: "/terms", label: "Terms & Conditions" }}
    />
  )
}
