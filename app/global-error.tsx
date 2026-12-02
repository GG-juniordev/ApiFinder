"use client"

/**
 * Last-resort boundary: replaces the root layout when it fails itself, so it
 * must render its own <html>/<body> and can't rely on globals.css, fonts or
 * the theme. Inline styles keep it readable in any case.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#09090b",
          color: "#fafafa",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <main role="alert" style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: 22, margin: "0 0 8px" }}>
            API Finder is having trouble
          </h1>
          <p style={{ color: "#a1a1aa", fontSize: 14, lineHeight: 1.6, margin: 0 }}>
            Something went wrong while loading the site. Please try again in a
            moment.
            {error.digest ? ` Reference: ${error.digest}` : ""}
          </p>
          <div style={{ marginTop: 24, display: "flex", gap: 8, justifyContent: "center" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                height: 40,
                padding: "0 16px",
                borderRadius: 8,
                border: 0,
                background: "#0ea5e9",
                color: "#09090b",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            {/* A full reload, not next/link: the app shell itself failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                height: 40,
                padding: "0 16px",
                borderRadius: 8,
                border: "1px solid #3f3f46",
                color: "#fafafa",
                display: "inline-flex",
                alignItems: "center",
                textDecoration: "none",
              }}
            >
              Go home
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
