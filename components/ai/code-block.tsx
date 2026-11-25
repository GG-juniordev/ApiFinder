"use client"

import { useEffect, useState } from "react"

import { CopyButton } from "@/components/api-detail/copy-button"
import { cn } from "@/lib/utils"

/** Fence tags the model commonly uses → shiki language ids. */
const LANG_ALIASES: Record<string, string> = {
  js: "javascript",
  ts: "typescript",
  py: "python",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  console: "bash",
  golang: "go",
  rs: "rust",
  "c++": "cpp",
  cs: "csharp",
  "c#": "csharp",
  kt: "kotlin",
  rb: "ruby",
  yml: "yaml",
  env: "dotenv",
}

type Highlighter = typeof import("shiki")["codeToHtml"]
let shikiLoader: Promise<Highlighter> | null = null
function loadShiki() {
  shikiLoader ??= import("shiki").then((mod) => mod.codeToHtml)
  return shikiLoader
}

/**
 * Fenced code with syntax highlighting (shiki, loaded on demand) on the
 * always-dark code surface used across API Finder, plus a copy button.
 * Renders plain text until the highlighter is ready, and re-highlights at
 * most every 150ms while the code is still streaming in.
 */
export function CodeBlock({
  code,
  language,
  className,
}: {
  code: string
  language?: string | null
  className?: string
}) {
  const lang = (language ?? "").toLowerCase()
  const shikiLang = LANG_ALIASES[lang] ?? (lang || "text")
  const [html, setHtml] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const codeToHtml = await loadShiki()
        let out: string
        try {
          out = await codeToHtml(code, { lang: shikiLang, theme: "github-dark" })
        } catch {
          out = await codeToHtml(code, { lang: "text", theme: "github-dark" })
        }
        if (!cancelled) setHtml(out)
      } catch {
        // Highlighting is cosmetic: keep the plain-text rendering.
      }
    }, 150)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [code, shikiLang])

  return (
    <div
      className={cn(
        "group/code relative my-3 overflow-hidden rounded-xl bg-zinc-950 ring-1 ring-white/10",
        className
      )}
    >
      <div className="flex h-9 items-center justify-between border-b border-white/10 pr-1 pl-3.5">
        <span className="font-display text-[11px] tracking-wide text-zinc-400 uppercase">
          {lang || "code"}
        </span>
        <CopyButton value={code} label="Copy code" tone="onDark" />
      </div>
      {html ? (
        <div
          className="overflow-x-auto px-3.5 py-3 font-display text-[13px] leading-relaxed [&_pre]:bg-transparent! [&_pre]:outline-none"
          // shiki escapes the code; the markup is generated locally.
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="overflow-x-auto px-3.5 py-3 font-display text-[13px] leading-relaxed text-zinc-100">
          <code>{code}</code>
        </pre>
      )}
    </div>
  )
}
