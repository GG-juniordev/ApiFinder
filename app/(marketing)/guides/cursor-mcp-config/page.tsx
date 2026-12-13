import type { Metadata } from "next"
import Link from "next/link"

import { ApiLogo } from "@/components/app/api-logo"
import { CodeSnippet } from "@/components/guides/code-snippet"
import {
  LegalDocument,
  type LegalSection,
} from "@/components/legal/legal-document"
import { JsonLd } from "@/components/seo/json-ld"
import { renderSkill } from "@/lib/ai/skills-bundle"
import { getCatalog } from "@/lib/ai/catalog"
import { toolingFor } from "@/lib/apis/agent-tooling"
import {
  mcpConfigFile,
  skillsInstallCommand,
  toolingEntries,
} from "@/lib/apis/agent-tooling-config"
import { getApiBySlug } from "@/lib/apis/queries"
import { guideBySlug, guidePath } from "@/lib/guides"
import { absoluteUrl, shareMetadata, SITE_URL } from "@/lib/site"

const GUIDE = guideBySlug("cursor-mcp-config")!
const PATH = guidePath(GUIDE.slug)

/** Catalog data (names, logos, Stripe's facts) refreshes with the catalog. */
export const revalidate = 3600

export const metadata: Metadata = {
  title: GUIDE.title,
  description: GUIDE.description,
  ...shareMetadata({
    path: PATH,
    title: GUIDE.title,
    description: GUIDE.description,
  }),
}

/** APIs used in the example configs: well known, hosted official MCP servers. */
const EXAMPLE_SLUGS = ["stripe", "supabase", "linear"] as const

/** The listing used for the SKILL.md sample. */
const SKILL_SLUG = "stripe"

const link =
  "font-medium text-slate-950 underline decoration-slate-300 underline-offset-4 hover:text-sky-700 hover:decoration-sky-400"

/**
 * Every snippet on this page is rendered by the same code that builds the
 * real exports (lib/ai/skills-bundle.ts, lib/apis/agent-tooling-config.ts)
 * from the catalog and the MCP Registry data, so the guide can't drift from
 * what users download.
 */
async function loadExamples() {
  const catalog = await getCatalog().catch(() => [])
  const bySlug = new Map(catalog.map((api) => [api.slug, api]))

  const examples = EXAMPLE_SLUGS.flatMap((slug) => {
    const tooling = toolingFor(slug)
    const api = bySlug.get(slug)
    return tooling?.mcp.length
      ? [{ slug, name: api?.name ?? slug, mcp: tooling.mcp }]
      : []
  })
  const entries = toolingEntries(examples)

  // Listings whose provider publishes an official MCP server, most popular first.
  const withMcp = catalog
    .filter((api) => (toolingFor(api.slug)?.mcp.length ?? 0) > 0)
    .sort((a, b) => b.popularityScore - a.popularityScore)

  const skillApi = await getApiBySlug(SKILL_SLUG).catch(() => null)
  const skillTooling = toolingFor(SKILL_SLUG)
  const install =
    skillApi?.sdks
      .find((sdk) => sdk.language === "TypeScript")
      ?.installs.find((i) => i.kind === "shell" && i.manager === "npm")
      ?.command ?? null
  const skill = skillApi
    ? renderSkill(
        {
          slug: SKILL_SLUG,
          name: skillApi.name,
          source: "catalog",
          catalogSlug: SKILL_SLUG,
          logoUrl: skillApi.logoUrl,
          domain: null,
          docsUrl: skillApi.docsUrl,
          apiKeyUrl: skillApi.apiKeyUrl,
          authType: skillApi.authType,
          install,
          reason: null,
          description: `${skillApi.tagline.replace(/[.\s]+$/, "")}.`,
          envVars: [
            {
              name: "STRIPE_SECRET_KEY",
              description: "Secret API key (server-side only)",
              secret: true,
            },
          ],
          // Written per stack by the AI in real exports; left out of the sample.
          setup: [],
          patterns: [],
          pitfalls: [],
          mcp: skillTooling?.mcp ?? [],
          skillRepos: [],
        },
        {
          language: "TypeScript",
          languageLabel: "TypeScript",
          packageManager: "npm",
          lockedMcp: 0,
          generatedAt: GUIDE.updated,
        }
      )
    : null

  // Providers that also publish their own Agent Skills.
  const skillRepos = withMcp
    .flatMap((api) =>
      (toolingFor(api.slug)?.skills ?? []).map((repo) => ({ api, repo }))
    )
    .slice(0, 3)

  return {
    entries,
    examples,
    withMcp,
    catalogSize: catalog.length,
    skill,
    skillName: skillApi?.name ?? "Stripe",
    skillRepos,
  }
}

export default async function CursorMcpGuidePage() {
  const {
    entries,
    examples,
    withMcp,
    catalogSize,
    skill,
    skillName,
    skillRepos,
  } = await loadExamples()
  const exampleNames = examples.map((e) => e.name).join(", ")
  const firstExample = examples[0]
  const firstUrl = firstExample?.mcp[0]?.remote?.url

  const sections: LegalSection[] = [
    {
      id: "what-you-get",
      title: "What the export contains",
      content: (
        <>
          <p>
            API Finder turns the APIs you pick into files your coding agent
            reads from the repo: instructions for using each API, and MCP server
            configs for the providers that publish an official server. One .zip,
            unzipped at your project root.
          </p>
          <div className="legal-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Agent</th>
                  <th scope="col">Instructions per API</th>
                  <th scope="col">MCP servers</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Claude Code</td>
                  <td>
                    <code>.claude/skills/&lt;api&gt;/SKILL.md</code>
                  </td>
                  <td>
                    <code>.mcp.json</code>
                  </td>
                </tr>
                <tr>
                  <td>Cursor</td>
                  <td>
                    <code>.cursor/rules/&lt;api&gt;.mdc</code>
                  </td>
                  <td>
                    <code>.cursor/mcp.json</code>
                  </td>
                </tr>
                <tr>
                  <td>Windsurf</td>
                  <td>
                    <code>.windsurf/rules/&lt;api&gt;.md</code>
                  </td>
                  <td>
                    <code>.windsurf/mcp_config.json</code>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Every bundle also has a combined <code>.env.example</code> (with
            each provider&apos;s API key link) and an{" "}
            <code>AGENT_SETUP_README.md</code>. Install commands, docs and key
            links come from the directory; MCP servers come only from the
            official MCP Registry and the providers themselves. {withMcp.length}{" "}
            of the {catalogSize} APIs in the directory publish one today.
          </p>
          <p>
            The skills, rules, <code>.env.example</code> and README are included
            on every plan. MCP configs and providers&apos; own Agent Skills are
            added on{" "}
            <Link href="/pricing" className={link}>
              Pro
            </Link>
            . The formats below are standard, so you can also copy them by hand.
          </p>
        </>
      ),
    },
    {
      id: "export",
      title: "Export your stack from API Finder",
      content: (
        <ol>
          <li>
            Find the APIs you need in the{" "}
            <Link href="/explore" className={link}>
              API directory
            </Link>
            , or open a listing such as{" "}
            <Link href="/api/stripe" className={link}>
              Stripe
            </Link>
            .
          </li>
          <li>
            Click <strong>Ask AI about this API</strong> on the listing, or
            start a chat in the AI Architect and describe your project. This
            needs a free account.
          </li>
          <li>
            Add the APIs you want to your <strong>Project Stack</strong> with{" "}
            <strong>Add to stack</strong>. With an empty stack, the export picks
            the APIs from your conversation.
          </li>
          <li>
            Open <strong>Project Stack → Download Agent Skills (.zip)</strong>,
            choose All Agents, Claude Code, Cursor or Windsurf, and download.
          </li>
          <li>
            Unzip it at the root of your repository. The folders start with a
            dot, so Finder (Cmd+Shift+.) and Explorer hide them by default.
          </li>
        </ol>
      ),
    },
    {
      id: "cursor",
      title: "Cursor: .cursor/mcp.json",
      content: (
        <>
          <p>
            Cursor reads project MCP servers from <code>.cursor/mcp.json</code>{" "}
            at the repo root (or <code>~/.cursor/mcp.json</code> for every
            project). This is the file API Finder generates for{" "}
            {exampleNames || "a stack"}:
          </p>
          {entries.length > 0 && (
            <CodeSnippet
              file=".cursor/mcp.json"
              code={mcpConfigFile(entries, "cursor")}
            />
          )}
          <ol>
            <li>
              Save it as <code>.cursor/mcp.json</code>, then turn the servers on
              in Cursor&apos;s settings under <strong>MCP</strong>.
            </li>
            <li>
              Hosted servers like these handle sign-in themselves the first time
              they connect. Servers that need a key read it from your
              environment as <code>{"${env:NAME}"}</code>; the names are listed
              in <code>.env.example</code>.
            </li>
            <li>
              The rules in <code>.cursor/rules/</code> are{" "}
              <em>Agent Requested</em> (<code>alwaysApply: false</code>): Cursor
              pulls an API&apos;s rule in when your request touches that API.
            </li>
          </ol>
        </>
      ),
    },
    {
      id: "claude-code",
      title: "Claude Code: .mcp.json and SKILL.md",
      content: (
        <>
          <p>
            Claude Code reads project MCP servers from <code>.mcp.json</code> at
            the repo root. Same stack, Claude Code&apos;s format:
          </p>
          {entries.length > 0 && (
            <CodeSnippet
              file=".mcp.json"
              code={mcpConfigFile(entries, "claude")}
            />
          )}
          <p>
            Claude Code asks you to approve project servers the first time it
            starts in the repo; check their status with <code>/mcp</code>. Keys
            use <code>{"${NAME}"}</code> from your environment.
            {firstExample && firstUrl && (
              <> To add one server without the file, use the CLI:</>
            )}
          </p>
          {firstExample && firstUrl && (
            <CodeSnippet
              file="Terminal"
              code={`claude mcp add --transport http ${entries[0]?.key ?? firstExample.slug} ${firstUrl}`}
            />
          )}
          <h3>Skills</h3>
          <p>
            Each API gets a skill in{" "}
            <code>.claude/skills/&lt;api&gt;/SKILL.md</code>. Its front-matter{" "}
            <code>description</code> tells Claude when to load it; the body
            holds the install command, authentication, the key link and the
            docs. Skills load automatically, and <code>/skills</code> lists
            them. Here is the {skillName} skill, abridged: real exports add
            setup steps, integration patterns and pitfalls written for your
            stack and language.
          </p>
          {skill && (
            <CodeSnippet
              file={`.claude/skills/${SKILL_SLUG}/SKILL.md`}
              code={skill}
            />
          )}
        </>
      ),
    },
    ...(skillRepos.length > 0
      ? [
          {
            id: "official-skills",
            title: "Providers' own Agent Skills",
            content: (
              <>
                <p>
                  Some providers publish their own Agent Skills. Install them
                  with the skills CLI (it writes to the{" "}
                  <code>.agents/skills</code> folder that supporting agents
                  read); Pro exports list them in each API&apos;s skill.
                </p>
                <CodeSnippet
                  file="Terminal"
                  code={skillRepos
                    .map(({ repo }) => skillsInstallCommand(repo.repo))
                    .join("\n")}
                />
                <p>
                  {skillRepos.map(({ api, repo }, i) => (
                    <span key={repo.repo}>
                      {i > 0 && (i === skillRepos.length - 1 ? " and " : ", ")}
                      <Link href={`/api/${api.slug}`} className={link}>
                        {api.name}
                      </Link>{" "}
                      ({repo.skills.length} skill
                      {repo.skills.length === 1 ? "" : "s"})
                    </span>
                  ))}
                  .
                </p>
              </>
            ),
          } satisfies LegalSection,
        ]
      : []),
    {
      id: "official-mcp-servers",
      title: "APIs with official MCP servers",
      content: (
        <>
          <p>
            The most saved listings whose provider publishes an MCP server. Each
            listing has the API key link, SDK install commands and docs.
          </p>
          <ul className="grid list-none grid-cols-1 gap-2 pl-0 sm:grid-cols-2">
            {withMcp.slice(0, 12).map((api) => (
              <li key={api.slug} className="m-0">
                <Link
                  href={`/api/${api.slug}`}
                  className="flex items-center gap-3 rounded-lg border border-slate-200/80 px-3 py-2 text-sm font-medium text-slate-900 no-underline transition-colors outline-none hover:border-sky-500/50 hover:bg-sky-500/5 focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <ApiLogo
                    name={api.name}
                    logoUrl={api.logoUrl}
                    className="size-6 rounded-md"
                  />
                  <span className="truncate">{api.name} API</span>
                </Link>
              </li>
            ))}
          </ul>
          <p>
            Browse all {catalogSize} APIs in the{" "}
            <Link href="/explore" className={link}>
              developer API directory
            </Link>
            .
          </p>
        </>
      ),
    },
  ]

  const url = absoluteUrl(PATH)
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${url}#article`,
        headline: GUIDE.title,
        description: GUIDE.description,
        url,
        mainEntityOfPage: url,
        dateModified: GUIDE.updated,
        inLanguage: "en",
        about: [
          "Model Context Protocol",
          "Cursor",
          "Claude Code",
          "Agent Skills",
        ],
        isPartOf: { "@id": `${SITE_URL}/#website` },
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: absoluteUrl("/"),
          },
          { "@type": "ListItem", position: 2, name: GUIDE.label, item: url },
        ],
      },
    ],
  }

  return (
    <>
      <JsonLd data={structuredData} />
      <LegalDocument
        eyebrow="Guide"
        title={GUIDE.title}
        updated={GUIDE.updated}
        intro={
          <p>
            How to give Cursor and Claude Code what they need to work with an
            API: an MCP server config, and a skill or rule with the install
            command, auth and docs. Copy the formats below, or export them for
            your whole stack from API Finder in one .zip.
          </p>
        }
        sections={sections}
        related={{ href: "/explore", label: "Explore APIs" }}
        footer={
          <p className="mt-6 border-t border-slate-200/80 pt-8 text-sm text-slate-600">
            Start from the{" "}
            <Link href="/explore" className={link}>
              API directory
            </Link>
            , or see what&apos;s included on each{" "}
            <Link href="/pricing" className={link}>
              plan
            </Link>
            .
          </p>
        }
      />
    </>
  )
}
