export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

export type ApiEntry = {
  name: string
  category: string
  description: string
  /** Monogram shown in the logo tile. */
  mark: string
  /** Tailwind classes for the logo tile background/foreground. */
  logo: string
  protocol: "REST" | "GraphQL" | "gRPC" | "WebSocket"
  auth: "API Key" | "OAuth 2.0" | "Bearer" | "Basic"
  sample: { method: HttpMethod; path: string }
  endpoints: number
  freeTier: boolean
  tags: string[]
}

/**
 * Placeholder catalog for the marketing page. Swap the monogram tiles for
 * real logos (e.g. from your CDN) once the directory is wired up.
 */
export const apiCatalog: ApiEntry[] = [
  {
    name: "Stripe",
    category: "Payments",
    description:
      "Payments, subscriptions, and invoicing for internet businesses.",
    mark: "S",
    logo: "bg-[#635BFF] text-white",
    protocol: "REST",
    auth: "Bearer",
    sample: { method: "POST", path: "/v1/payment_intents" },
    endpoints: 312,
    freeTier: true,
    tags: ["Webhooks", "SDKs"],
  },
  {
    name: "OpenAI",
    category: "AI",
    description: "Text, image, and audio models behind a single API.",
    mark: "O",
    logo: "bg-zinc-950 text-white",
    protocol: "REST",
    auth: "Bearer",
    sample: { method: "POST", path: "/v1/responses" },
    endpoints: 64,
    freeTier: false,
    tags: ["Streaming", "LLM"],
  },
  {
    name: "Supabase",
    category: "Database",
    description: "Postgres with auto-generated REST, auth, and storage.",
    mark: "S",
    logo: "bg-[#1C1C1C] text-[#3ECF8E]",
    protocol: "REST",
    auth: "API Key",
    sample: { method: "GET", path: "/rest/v1/{table}" },
    endpoints: 48,
    freeTier: true,
    tags: ["Realtime", "Postgres"],
  },
  {
    name: "Anthropic",
    category: "AI",
    description: "Claude models for reasoning, coding, and agents.",
    mark: "A",
    logo: "bg-[#D97757] text-[#1F1E1D]",
    protocol: "REST",
    auth: "API Key",
    sample: { method: "POST", path: "/v1/messages" },
    endpoints: 22,
    freeTier: false,
    tags: ["Streaming", "Tools"],
  },
  {
    name: "Twilio",
    category: "Messaging",
    description: "Programmable SMS, voice, and WhatsApp messaging.",
    mark: "T",
    logo: "bg-[#F22F46] text-white",
    protocol: "REST",
    auth: "Basic",
    sample: { method: "POST", path: "/Accounts/{sid}/Messages" },
    endpoints: 196,
    freeTier: true,
    tags: ["SMS", "Voice"],
  },
  {
    name: "Resend",
    category: "Messaging",
    description: "Email for developers, built around React templates.",
    mark: "R",
    logo: "bg-zinc-900 text-white",
    protocol: "REST",
    auth: "Bearer",
    sample: { method: "POST", path: "/emails" },
    endpoints: 18,
    freeTier: true,
    tags: ["Email", "Webhooks"],
  },
  {
    name: "Clerk",
    category: "Auth",
    description: "User management, sessions, and organizations.",
    mark: "C",
    logo: "bg-[#6C47FF] text-white",
    protocol: "REST",
    auth: "Bearer",
    sample: { method: "GET", path: "/v1/users" },
    endpoints: 87,
    freeTier: true,
    tags: ["SSO", "MFA"],
  },
  {
    name: "Mapbox",
    category: "Maps",
    description: "Geocoding, directions, and custom vector maps.",
    mark: "M",
    logo: "bg-[#4264FB] text-white",
    protocol: "REST",
    auth: "API Key",
    sample: { method: "GET", path: "/geocoding/v5/{query}" },
    endpoints: 41,
    freeTier: true,
    tags: ["Geo", "Tiles"],
  },
  {
    name: "GitHub",
    category: "DevTools",
    description: "Repositories, issues, actions, and pull requests.",
    mark: "G",
    logo: "bg-[#24292F] text-white",
    protocol: "GraphQL",
    auth: "OAuth 2.0",
    sample: { method: "GET", path: "/repos/{owner}/{repo}" },
    endpoints: 900,
    freeTier: true,
    tags: ["Git", "CI"],
  },
  {
    name: "Algolia",
    category: "Search",
    description: "Hosted full-text search with typo tolerance.",
    mark: "A",
    logo: "bg-[#003DFF] text-white",
    protocol: "REST",
    auth: "API Key",
    sample: { method: "POST", path: "/1/indexes/{index}/query" },
    endpoints: 74,
    freeTier: true,
    tags: ["Search", "Analytics"],
  },
  {
    name: "Spotify",
    category: "Media",
    description: "Tracks, playlists, and playback for music apps.",
    mark: "S",
    logo: "bg-[#1DB954] text-zinc-950",
    protocol: "REST",
    auth: "OAuth 2.0",
    sample: { method: "GET", path: "/v1/search" },
    endpoints: 95,
    freeTier: true,
    tags: ["Music", "Playback"],
  },
  {
    name: "Plaid",
    category: "Payments",
    description: "Connect bank accounts and sync transactions.",
    mark: "P",
    logo: "bg-[#111111] text-white",
    protocol: "REST",
    auth: "API Key",
    sample: { method: "POST", path: "/transactions/sync" },
    endpoints: 120,
    freeTier: false,
    tags: ["Banking", "Fintech"],
  },
]

/** Method badges tuned for dark surfaces (all pairs pass 4.5:1 text contrast). */
export const methodStyles: Record<HttpMethod, string> = {
  GET: "bg-sky-500/10 text-sky-300 ring-1 ring-sky-500/30",
  POST: "bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30",
  PUT: "bg-amber-500/15 text-amber-200 ring-1 ring-amber-500/30",
  PATCH: "bg-amber-500/15 text-amber-200 ring-1 ring-amber-500/30",
  DELETE: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30",
}
