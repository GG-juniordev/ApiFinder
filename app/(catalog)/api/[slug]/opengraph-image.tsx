import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

import { getApiBySlug } from "@/lib/apis/queries"
import { SITE_URL } from "@/lib/site"

/**
 * Share card for one API (1200×630): its logo, name, tagline and the facts
 * developers look for. File-based, so it overrides the site-wide card that
 * shareMetadata() points to. Falls back to a monogram without a local logo.
 */

export const alt = "API details on API Finder"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

async function publicDataUrl(path: string) {
  try {
    const file = await readFile(join(process.cwd(), "public", path))
    return `data:image/png;base64,${file.toString("base64")}`
  } catch {
    return null
  }
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const api = await getApiBySlug(slug).catch(() => null)
  const [icon, logo] = await Promise.all([
    publicDataUrl("favicon.png"),
    api?.logoUrl?.startsWith("/") ? publicDataUrl(api.logoUrl.slice(1)) : null,
  ])

  const name = api?.name ?? "API Finder"
  const tagline = api?.tagline ?? "Find the right APIs. Ship your stack in minutes."
  const facts = api
    ? [api.category, api.pricing, api.protocol, api.authType === "None" ? "No auth" : api.authType]
    : []

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 80px",
          background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
          color: "#0f172a",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {icon && (
            // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>
            <img src={icon} width={52} height={52} alt="" />
          )}
          <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: -1 }}>API Finder</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 168,
              height: 168,
              flexShrink: 0,
              borderRadius: 40,
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              boxShadow: "0 20px 40px -20px rgba(15,23,42,0.35)",
            }}
          >
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>
              <img src={logo} width={112} height={112} alt="" />
            ) : (
              <span style={{ fontSize: 84, fontWeight: 700, color: "#0ea5e9" }}>
                {name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 820 }}>
            <div style={{ display: "flex", fontSize: 76, fontWeight: 700, letterSpacing: -3, lineHeight: 1.02 }}>
              {api ? `${name} API` : name}
            </div>
            <div style={{ display: "flex", fontSize: 32, color: "#475569", lineHeight: 1.25 }}>
              {tagline.length > 90 ? `${tagline.slice(0, 88)}…` : tagline}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 12 }}>
            {facts.map((fact) => (
              <div
                key={fact}
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: 48,
                  padding: "0 20px",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  background: "#ffffff",
                  fontSize: 24,
                  color: "#334155",
                }}
              >
                {fact}
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              height: 52,
              padding: "0 24px",
              borderRadius: 12,
              background: "#0ea5e9",
              color: "#020617",
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            {`${new URL(SITE_URL).host}/api/${api?.slug ?? ""}`}
          </div>
        </div>
      </div>
    ),
    size
  )
}
