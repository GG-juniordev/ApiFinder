// Generates supabase/seed.sql from the seed catalog in lib/apis/ (single source of truth).
// Usage: pnpm db:seed:generate   (Node 22.18+/24 runs the .ts imports natively)
import { existsSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import {
  AUTH_TYPES,
  CATEGORIES,
  LANGUAGES,
  PRICING,
  PROTOCOLS,
} from "../lib/apis/constants.ts"
import { seedApis as coreApis } from "../lib/apis/seed-data.ts"
import { seedApisExtra1 } from "../lib/apis/seed-data-extra-1.ts"
import { seedApisExtra2 } from "../lib/apis/seed-data-extra-2.ts"
import { seedDetails } from "../lib/apis/seed-details.ts"
import { seedSdks } from "../lib/apis/seed-sdks.ts"
import { SELF_HOSTED, seedCredentials } from "../lib/apis/seed-credentials.ts"
import {
  buildSdk,
  httpClientSdk,
  packageFromCommand,
  sdkFromLegacy,
} from "../lib/apis/install-commands.ts"

const seedApis = [...coreApis, ...seedApisExtra1, ...seedApisExtra2]
const outFile = fileURLToPath(new URL("../supabase/seed.sql", import.meta.url))
const logoFile = (slug) =>
  fileURLToPath(new URL(`../public/logos/${slug}.png`, import.meta.url))
/** Logos are self-hosted official favicons (see scripts/fetch-logos.mjs). */
const logoUrl = (slug) => `/logos/${slug}.png`

/** Escape a value as a SQL string literal. */
const str = (value) => `'${String(value).replaceAll("'", "''")}'`
const textArray = (values) => `array[${values.map(str).join(", ")}]::text[]`
const nullable = (value) => (value == null ? "null" : str(value))
const jsonb = (value) => `${str(JSON.stringify(value))}::jsonb`

// Fail fast on data mistakes the database (or the UI filters) would reject.
const problems = []
const slugs = new Set()
const names = new Set()
for (const api of seedApis) {
  const where = api.slug ?? "(missing slug)"
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(api.slug))
    problems.push(`${where}: invalid slug`)
  if (slugs.has(api.slug)) problems.push(`${where}: duplicate slug`)
  if (names.has(api.name))
    problems.push(`${where}: duplicate name "${api.name}"`)
  slugs.add(api.slug)
  names.add(api.name)
  if (!api.name || api.name.length > 80) problems.push(`${where}: bad name`)
  if (!api.tagline || api.tagline.length > 120)
    problems.push(`${where}: bad tagline`)
  if (!api.description) problems.push(`${where}: missing description`)
  if (!CATEGORIES.includes(api.category))
    problems.push(`${where}: unknown category ${api.category}`)
  if (!PROTOCOLS.includes(api.protocol))
    problems.push(`${where}: unknown protocol ${api.protocol}`)
  if (!AUTH_TYPES.includes(api.authType))
    problems.push(`${where}: unknown auth ${api.authType}`)
  if (!PRICING.includes(api.pricing))
    problems.push(`${where}: unknown pricing ${api.pricing}`)
  for (const lang of api.languages ?? []) {
    if (!LANGUAGES.includes(lang))
      problems.push(`${where}: unknown language ${lang}`)
  }
  if (!api.languages?.length) problems.push(`${where}: no languages`)
  if (!/^https:\/\//.test(api.docsUrl))
    problems.push(`${where}: docsUrl must be https`)
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(api.domain ?? ""))
    problems.push(`${where}: invalid domain`)
  if (api.iconUrl && !/^https:\/\//.test(api.iconUrl))
    problems.push(`${where}: iconUrl must be https`)
  if (!existsSync(logoFile(api.slug)))
    problems.push(
      `${where}: missing public/logos/${api.slug}.png (run pnpm logos:fetch)`
    )
  if (!Number.isInteger(api.popularityScore) || api.popularityScore < 0)
    problems.push(`${where}: bad popularityScore`)
  if (!Number.isInteger(api.daysAgo) || api.daysAgo < 0)
    problems.push(`${where}: bad daysAgo`)
}
// Detail entries must match a seeded API and be well-formed.
for (const [slug, details] of Object.entries(seedDetails)) {
  const where = `details/${slug}`
  if (!slugs.has(slug)) problems.push(`${where}: no API with this slug`)
  if (!/^https:\/\//.test(details.baseUrl ?? ""))
    problems.push(`${where}: baseUrl must be https`)
  for (const key of ["githubUrl", "statusUrl"]) {
    if (details[key] && !/^https:\/\//.test(details[key]))
      problems.push(`${where}: ${key} must be https`)
  }
  if (!details.curl?.startsWith("curl "))
    problems.push(`${where}: curl must start with "curl "`)
  const languages = new Set()
  for (const sdk of details.sdks ?? []) {
    if (!sdk.language || !sdk.install)
      problems.push(`${where}: incomplete sdk entry`)
    if (languages.has(sdk.language))
      problems.push(`${where}: duplicate sdk ${sdk.language}`)
    languages.add(sdk.language)
  }
}
// Credentials pages: every keyed API has one (unless self-hosted), public
// APIs (auth "None") have none, and all are https.
for (const api of seedApis) {
  const url = seedCredentials[api.slug]
  const where = `credentials/${api.slug}`
  if (api.authType === "None" && url)
    problems.push(`${where}: auth is None, remove the credentials URL`)
  if (api.authType !== "None" && !url && !SELF_HOSTED.has(api.slug))
    problems.push(`${where}: missing credentials URL (or add to SELF_HOSTED)`)
  if (url && !/^https:\/\/\S+$/.test(url))
    problems.push(`${where}: credentials URL must be https`)
}
for (const slug of Object.keys(seedCredentials)) {
  if (!slugs.has(slug)) problems.push(`credentials/${slug}: no API with this slug`)
}
// SDK packages: known slugs and languages, no language defined twice.
for (const [slug, specs] of Object.entries(seedSdks)) {
  const where = `sdks/${slug}`
  if (!slugs.has(slug)) problems.push(`${where}: no API with this slug`)
  for (const [language, spec] of Object.entries(specs)) {
    if (!LANGUAGES.includes(language))
      problems.push(`${where}: unknown language ${language}`)
    const pkg = typeof spec === "string" ? spec : (spec.package ?? spec.note)
    if (!pkg?.trim()) problems.push(`${where}: empty package for ${language}`)
    if (
      language === "Swift" &&
      spec.note === undefined &&
      !/^https:\/\//.test(pkg)
    )
      problems.push(`${where}: Swift package must be a https Git URL`)
    if (
      /^(Java|Kotlin)$/.test(language) &&
      typeof pkg === "string" &&
      !spec.note &&
      !/^[\w.-]+:[\w.-]+$/.test(pkg)
    )
      problems.push(`${where}: ${language} package must be group:artifact`)
    if (seedDetails[slug]?.sdks.some((sdk) => sdk.language === language))
      problems.push(`${where}: ${language} is already in seed-details.ts`)
  }
}
// Curated install commands must be parseable unless they are notes on
// purpose (SDKs downloaded outside a package manager).
for (const [slug, details] of Object.entries(seedDetails)) {
  for (const sdk of details.sdks ?? []) {
    const isNote =
      /^[A-Z]/.test(sdk.install) && !sdk.install.startsWith("Install-")
    if (!isNote && !packageFromCommand(sdk.install))
      problems.push(
        `details/${slug}: can't parse ${sdk.language} install "${sdk.install}"`
      )
  }
}

/**
 * Every language an API lists gets a quick install: its SDK when it has one
 * (curated or from seed-sdks.ts), otherwise the recommended HTTP client.
 * SDKs in languages the API doesn't list are appended after.
 */
function sdksFor(api) {
  const byLanguage = new Map()
  for (const sdk of seedDetails[api.slug]?.sdks ?? [])
    byLanguage.set(
      sdk.language,
      sdkFromLegacy(sdk.language, sdk.install, sdk.community)
    )
  for (const [language, spec] of Object.entries(seedSdks[api.slug] ?? {}))
    byLanguage.set(language, buildSdk(language, spec))
  const listed = api.languages.map(
    (language) => byLanguage.get(language) ?? httpClientSdk(language)
  )
  const extra = [...byLanguage.values()].filter(
    (sdk) => !api.languages.includes(sdk.language)
  )
  return [...listed, ...extra].filter(Boolean)
}
const sdksBySlug = new Map(seedApis.map((api) => [api.slug, sdksFor(api)]))
for (const [slug, sdks] of sdksBySlug) {
  for (const sdk of sdks) {
    if (!sdk.installs.length)
      problems.push(`${slug}: ${sdk.language} has no installs`)
  }
}

if (problems.length) {
  console.error(
    `Seed data has ${problems.length} problem(s):\n  ${problems.join("\n  ")}`
  )
  process.exit(1)
}

const rows = seedApis.map((api) => {
  const details = seedDetails[api.slug]
  return `  (${[
    str(api.slug),
    str(api.name),
    str(api.tagline),
    str(api.description),
    str(logoUrl(api.slug)),
    str(api.category),
    str(api.protocol),
    str(api.authType),
    str(api.pricing),
    textArray(api.languages),
    api.popularityScore,
    str(api.docsUrl),
    api.isFeatured ? "true" : "false",
    `now() - interval '${api.daysAgo} days'`,
    str(`https://${api.domain}`),
    nullable(details?.baseUrl),
    nullable(details?.githubUrl),
    nullable(details?.statusUrl),
    nullable(details?.curl),
    jsonb(sdksBySlug.get(api.slug)),
    nullable(seedCredentials[api.slug]),
  ].join(", ")})`
})

const allSdks = [...sdksBySlug.values()].flat()
const sdkStats = {
  total: allSdks.length,
  official: allSdks.filter((sdk) => sdk.kind === "official").length,
  installs: allSdks.reduce((sum, sdk) => sum + sdk.installs.length, 0),
}

const sql = `-- =============================================================================
-- API Finder seed: ${seedApis.length} APIs (${Object.keys(seedDetails).length} with curated details)
-- Quick installs: ${sdkStats.total} language entries (${sdkStats.official} official SDKs),
-- ${sdkStats.installs} package-manager install lines.
-- GENERATED by scripts/generate-seed-sql.mjs from lib/apis/seed-*.ts.
-- Credentials pages: ${Object.keys(seedCredentials).length} APIs with a "Get API key" link.
-- Requires migrations 20261124000200_api_details.sql and
-- 20261124000600_api_key_urls.sql.
-- Do not edit by hand; edit the data file and regenerate.
-- Idempotent: re-running updates existing rows (matched by slug) and keeps
-- live saves in popularity_score at least as high as the seeded baseline.
-- =============================================================================

insert into public.apis (
  slug, name, tagline, description, logo_url, category, protocol, auth_type,
  pricing, languages, popularity_score, docs_url, is_featured, created_at,
  website_url, base_url, github_url, status_url, curl_example, sdks, api_key_url
) values
${rows.join(",\n")}
on conflict (slug) do update set
  name             = excluded.name,
  tagline          = excluded.tagline,
  description      = excluded.description,
  logo_url         = excluded.logo_url,
  category         = excluded.category,
  protocol         = excluded.protocol,
  auth_type        = excluded.auth_type,
  pricing          = excluded.pricing,
  languages        = excluded.languages,
  popularity_score = greatest(public.apis.popularity_score, excluded.popularity_score),
  docs_url         = excluded.docs_url,
  is_featured      = excluded.is_featured,
  website_url      = excluded.website_url,
  base_url         = excluded.base_url,
  github_url       = excluded.github_url,
  status_url       = excluded.status_url,
  curl_example     = excluded.curl_example,
  sdks             = excluded.sdks,
  api_key_url      = excluded.api_key_url;
`

writeFileSync(outFile, sql)
console.log(
  `Wrote ${seedApis.length} APIs (${Object.keys(seedDetails).length} with details, ` +
    `${sdkStats.total} SDK entries / ${sdkStats.official} official / ` +
    `${sdkStats.installs} install lines) to supabase/seed.sql`
)
