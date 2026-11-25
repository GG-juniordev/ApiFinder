import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowUpRight, BookOpen, KeyRound, ShieldCheck, Terminal, WandSparkles } from "lucide-react"

import { CopyButton } from "@/components/api-detail/copy-button"
import { keyLabel } from "@/lib/apis/credentials"
import type { ApiDetails } from "@/lib/apis/types"
import { cn } from "@/lib/utils"

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-sky-500"

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}

/** Conventional env var names for this API's credentials. */
function envLines(api: ApiDetails): string[] {
  const prefix = api.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "_")
  switch (api.authType) {
    case "OAuth2":
      return [`${prefix}_CLIENT_ID=your_client_id`, `${prefix}_CLIENT_SECRET=your_client_secret`]
    case "Bearer":
      return [`${prefix}_TOKEN=your_token`]
    case "None":
      return []
    default:
      return [`${prefix}_API_KEY=your_api_key`]
  }
}

function Step({
  index,
  icon: StepIcon,
  title,
  children,
  last = false,
}: {
  index: number
  icon: typeof KeyRound
  title: string
  children: ReactNode
  last?: boolean
}) {
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {/* Connector to the next step */}
      {!last && (
        <span
          aria-hidden="true"
          className="absolute top-10 bottom-1 left-[1.1875rem] w-px bg-border"
        />
      )}
      <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-xs">
        <StepIcon aria-hidden="true" className="size-4" />
        <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-sky-500 font-display text-[10px] font-semibold text-zinc-950 tabular-nums">
          {index}
        </span>
      </span>
      <div className="min-w-0 flex-1 pt-1.5">
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
        <div className="mt-1.5 text-sm text-muted-foreground">{children}</div>
      </div>
    </li>
  )
}

function CodeLine({ value, label }: { value: string; label: string }) {
  return (
    <div className="mt-2.5 flex items-center gap-1 rounded-lg bg-zinc-950 py-1 pr-1 pl-3 ring-1 ring-white/10">
      <code className="min-w-0 flex-1 overflow-x-auto font-display text-[13px] whitespace-pre text-zinc-100">
        {value}
      </code>
      <CopyButton value={value} label={label} tone="onDark" />
    </div>
  )
}

/**
 * "Start building": the path from nothing to a first working call, for every
 * API: credentials, safe storage, first request, then AI-generated code.
 */
export function GetStarted({ api }: { api: ApiDetails }) {
  const env = envLines(api)
  const needsAuth = api.authType !== "None"
  let step = 0

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <ol>
        {/* 1. Credentials */}
        <Step
          index={++step}
          icon={KeyRound}
          title={needsAuth ? keyLabel(api.authType).replace(/^Get/, "Get your") : "No credentials needed"}
        >
          {!needsAuth ? (
            <p>{api.name} is a public API: you can call it right away without signing up.</p>
          ) : api.apiKeyUrl ? (
            <>
              <p>
                Create {api.authType === "OAuth2" ? "an app and copy its client credentials" : "a key"} in the{" "}
                {api.name} dashboard. Most providers offer a free test or sandbox key.
              </p>
              <a
                href={api.apiKeyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "group mt-3 inline-flex h-9 items-center gap-2 rounded-lg bg-sky-500 px-3.5 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] transition-colors hover:bg-sky-400",
                  focusRing
                )}
              >
                <KeyRound aria-hidden="true" className="size-4" />
                {keyLabel(api.authType)}
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
                <span className="sr-only">(opens {hostname(api.apiKeyUrl)} in a new tab)</span>
              </a>
            </>
          ) : (
            <p>
              Credentials are issued by your own {api.name} deployment. See the{" "}
              <a
                href={api.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn("font-medium text-foreground underline-offset-2 hover:underline", focusRing)}
              >
                authentication docs
              </a>
              .
            </p>
          )}
        </Step>

        {/* 2. Store it safely */}
        {env.length > 0 && (
          <Step index={++step} icon={ShieldCheck} title="Keep it out of your code">
            <p>
              Put it in your <code className="rounded bg-muted px-1 py-0.5 font-display text-xs text-foreground">.env</code>{" "}
              file and read it at runtime. Never commit it: add{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-display text-xs text-foreground">.env</code> to{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-display text-xs text-foreground">.gitignore</code>.
            </p>
            <CodeLine value={env.join("\n")} label="Copy .env lines" />
          </Step>
        )}

        {/* 3. First request */}
        <Step index={++step} icon={Terminal} title="Make your first request">
          <p>
            {api.curlExample
              ? "Run the request in Quick install above, or call the API from the SDK you installed."
              : "Install the SDK above, then follow the provider's quick start for your first call."}
          </p>
          {api.baseUrl && <CodeLine value={api.baseUrl} label="Copy base URL" />}
          <a
            href={api.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-2 hover:underline",
              focusRing
            )}
          >
            <BookOpen aria-hidden="true" className="size-4 text-muted-foreground" />
            Full API reference
            <ArrowUpRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
          </a>
        </Step>

        {/* 4. AI */}
        <Step index={++step} icon={WandSparkles} title="Generate the integration" last>
          <p>
            Get working code for your language and package manager, with auth, error handling and
            retries, or compare {api.name} with alternatives.
          </p>
          <Link
            href={`/ai?api=${encodeURIComponent(api.slug)}`}
            className={cn(
              "mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3.5 text-sm font-medium transition-colors hover:bg-muted",
              focusRing
            )}
          >
            <WandSparkles aria-hidden="true" className="size-4 text-sky-500" />
            Build it with AI
          </Link>
        </Step>
      </ol>
    </div>
  )
}
