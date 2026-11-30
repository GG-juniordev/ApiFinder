import type { Metadata } from "next"
import Link from "next/link"

import {
  LegalDocument,
  type LegalSection,
} from "@/components/legal/legal-document"
import { LEGAL } from "@/lib/legal"
import {
  EXPLORER_DAILY_MESSAGES,
  EXPLORER_PROJECT_LIMIT,
  TEAM_SEATS,
} from "@/lib/pricing"
import { shareMetadata } from "@/lib/site"

const TITLE = "Terms & Conditions"
const DESCRIPTION =
  "The rules for using API Finder: acceptable use, free and paid plan limits, billing, AI-generated recommendations, API submissions and account termination."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMetadata({ path: "/terms", title: TITLE, description: DESCRIPTION }),
}

const sections: LegalSection[] = [
  {
    id: "acceptance",
    title: "Acceptance of these terms",
    content: (
      <>
        <p>
          These Terms govern your use of {LEGAL.product}, operated by{" "}
          {LEGAL.company}. By creating an account or using the service, you
          agree to them. If you use API Finder on behalf of an organization, you
          confirm you&apos;re authorized to accept these Terms for it.
        </p>
        <p>
          Our <Link href="/privacy">Privacy Policy</Link> explains how we handle
          your personal data.
        </p>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Your account",
    content: (
      <ul>
        <li>You must be at least 16 years old to create an account.</li>
        <li>
          Keep your sign-in details secure. You&apos;re responsible for activity
          on your account.
        </li>
        <li>
          Give us accurate information, and keep your email address current.
        </li>
      </ul>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    content: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>
            Scrape, mirror or bulk-download the directory, or resell access to
            it.
          </li>
          <li>
            Get around plan limits: for example, by creating multiple free
            accounts or automating requests to the AI workspace.
          </li>
          <li>
            Use the AI workspace to generate malware or spam, or anything
            illegal or harmful.
          </li>
          <li>
            Submit APIs you have no right to list, or misleading, infringing or
            malicious listings.
          </li>
          <li>
            Probe, overload or disrupt the service or its infrastructure, or
            access other users&apos; data.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "plans",
    title: "Free and paid plans",
    content: (
      <>
        <ul>
          <li>
            <strong>Explorer (free)</strong> includes the full directory, up to{" "}
            {EXPLORER_PROJECT_LIMIT} AI project chats and{" "}
            {EXPLORER_DAILY_MESSAGES} AI messages in any rolling 24-hour period.
          </li>
          <li>
            <strong>Pro Developer</strong> removes the project cap and raises AI
            limits for one user.
          </li>
          <li>
            <strong>Team</strong> includes Pro features and will support up to{" "}
            {TEAM_SEATS} seats. Features marked &ldquo;Soon&rdquo; on our{" "}
            <Link href="/pricing">pricing page</Link> are not yet available, and
            we don&apos;t promise a release date for them.
          </li>
        </ul>
        <p>
          &ldquo;Unlimited&rdquo; and &ldquo;higher limits&rdquo; are subject to
          fair use. To protect the service, we may throttle usage that is
          automated or far beyond normal individual use.
        </p>
      </>
    ),
  },
  {
    id: "billing",
    title: "Billing, renewals and cancellation",
    content: (
      <ul>
        <li>
          Paid plans are billed in advance through Stripe, monthly or yearly,
          and renew automatically until you cancel.
        </li>
        <li>
          You can cancel at any time in Settings → Billing &amp; plan. Paid
          features stay on until the end of the current period. After that, your
          account moves back to Explorer.
        </li>
        <li>Upgrades, downgrades and billing-cycle changes are prorated.</li>
        <li>
          Fees are non-refundable except where the law requires otherwise,
          including any statutory right of withdrawal.
        </li>
        <li>
          If we change prices, we&apos;ll tell you at least 30 days before the
          change applies to your next renewal.
        </li>
      </ul>
    ),
  },
  {
    id: "ai-disclaimer",
    title: "AI-generated recommendations",
    content: (
      <>
        <p>
          The AI workspace uses Claude models by Anthropic and live web search
          to suggest APIs, install commands, code and agent setup prompts. AI
          output can be <strong>incomplete, outdated or wrong</strong>.
        </p>
        <ul>
          <li>
            Before you rely on a recommendation, check pricing, rate limits,
            licenses, terms and security with the API provider.
          </li>
          <li>
            Review generated code and agent prompts before you run them, and
            never paste secrets into a chat.
          </li>
          <li>
            Recommendations are informational and not professional advice. You
            are responsible for what you build with them.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "third-party-apis",
    title: "Third-party APIs",
    content: (
      <p>
        API Finder lists APIs run by other companies and links to their
        dashboards (such as &ldquo;Get API Key&rdquo; links). We don&apos;t
        operate, endorse or guarantee those services. Your use of them is
        governed by their own terms. Listings and pricing details may change
        without notice.
      </p>
    ),
  },
  {
    id: "submissions",
    title: "API submissions",
    content: (
      <ul>
        <li>
          You keep ownership of everything you submit: names, descriptions,
          logos and links.
        </li>
        <li>
          You grant us a worldwide, non-exclusive, royalty-free licence to host,
          display, adapt (for example, resize a logo or edit a description for
          length) and promote your listing on API Finder.
        </li>
        <li>
          You confirm you have the right to submit it and that it&apos;s
          accurate.
        </li>
        <li>
          We review every submission and may accept, edit, reject or remove a
          listing at our discretion. Featured placements are clearly labelled.
        </li>
      </ul>
    ),
  },
  {
    id: "our-content",
    title: "Our content",
    content: (
      <p>
        The API Finder product, design, curated catalog and software are owned
        by {LEGAL.company} and protected by intellectual property laws. These
        Terms give you a personal, non-transferable right to use the service.
        They don&apos;t transfer any ownership. You own the code and prompts you
        generate for your own projects.
      </p>
    ),
  },
  {
    id: "termination",
    title: "Suspension and termination",
    content: (
      <ul>
        <li>
          You can delete your account at any time in Settings. Deletion is
          permanent.
        </li>
        <li>
          We may suspend or close accounts that break these Terms or put the
          service or other users at risk. Unless the breach is serious, we give
          notice first.
        </li>
        <li>
          If we close a paid account without cause, we&apos;ll refund the unused
          part of the current period.
        </li>
      </ul>
    ),
  },
  {
    id: "liability",
    title: "Warranties and liability",
    content: (
      <>
        <p>
          The service is provided &ldquo;as is&rdquo;. To the extent the law
          allows, we disclaim implied warranties of merchantability, fitness for
          a particular purpose and non-infringement.
        </p>
        <p>
          To the extent the law allows, our total liability for any claim is
          limited to the amount you paid us in the 12 months before it arose. We
          are not liable for indirect or consequential losses. Nothing in these
          Terms limits liability that cannot be limited by law, or your rights
          as a consumer.
        </p>
      </>
    ),
  },
  {
    id: "law",
    title: "Governing law and changes",
    content: (
      <>
        <p>
          These Terms are governed by {LEGAL.governingLaw}. If you&apos;re a
          consumer, you also keep the protection of the mandatory laws of the
          country you live in.
        </p>
        <p>
          We may update these Terms. If we make material changes, we&apos;ll
          notify you at least 14 days in advance. If you keep using API Finder
          after they take effect, you accept the updated Terms.
        </p>
      </>
    ),
  },
]

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Terms & Conditions"
      intro={
        <p>
          These Terms explain the rules for using API Finder: what&apos;s
          included in each plan, how billing works, what to keep in mind about
          AI-generated recommendations and who owns what. Please read them
          carefully.
        </p>
      }
      sections={sections}
      related={{ href: "/privacy", label: "Privacy Policy" }}
    />
  )
}
