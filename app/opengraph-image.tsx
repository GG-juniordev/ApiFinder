import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

import { CATALOG_SIZE_LABEL } from "@/lib/marketing/showcase"
import { SITE_URL } from "@/lib/site"

/** Default share card for every page (light brand card, 1200×630). */

export const alt = "API Finder: find the right APIs and build your stack with AI"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const LOGOS = ["stripe", "openai", "anthropic", "supabase", "github", "resend"]

async function dataUrl(path: string) {
  const file = await readFile(join(process.cwd(), "public", path))
  return `data:image/png;base64,${file.toString("base64")}`
}

export default async function Image() {
  const [icon, ...logos] = await Promise.all([
    dataUrl("favicon.png"),
    ...LOGOS.map((slug) => dataUrl(`logos/${slug}.png`)),
  ])

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
          color: "#0f172a",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> */}
          <img src={icon} width={64} height={64} alt="" />
          <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>API Finder</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              fontSize: 72,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -3,
              maxWidth: 940,
            }}
          >
            Find the right APIs. Ship your stack in minutes.
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#475569", maxWidth: 960 }}>
            {`${CATALOG_SIZE_LABEL} curated APIs · direct API key links · Agent Skills & MCP for Cursor and Claude Code`}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 14 }}>
            {logos.map((src, i) => (
              <div
                key={LOGOS[i]}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> */}
                <img src={src} width={38} height={38} alt="" />
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              height: 56,
              padding: "0 28px",
              borderRadius: 12,
              background: "#0ea5e9",
              color: "#020617",
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            {new URL(SITE_URL).host}
          </div>
        </div>
      </div>
    ),
    size
  )
}
