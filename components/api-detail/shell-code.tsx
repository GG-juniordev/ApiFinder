import type { ReactNode } from "react"

/**
 * Tiny, dependency-free highlighter for the shell snippets on API pages
 * (cURL examples, install commands). Colors are tuned for the always-dark
 * code surfaces.
 */
const TOKEN =
  /("(?:[^"\\]|\\.)*")|('[^']*')|(\$\([^)]*\)|\$[A-Za-z_][A-Za-z0-9_]*)|((?<=^|\s)--?[A-Za-z][\w-]*)|(\\(?=\r?\n|$))/g

const CLASSES = [
  "text-emerald-300", // "double quoted"
  "text-emerald-300", // 'single quoted' (may span lines)
  "text-amber-200", // $VARIABLE / $(command)
  "text-violet-300", // -H / --data-urlencode
  "text-zinc-500", // line continuation
]

export function ShellCode({ code }: { code: string }) {
  const nodes: ReactNode[] = []
  let last = 0
  let first = true

  const pushPlain = (text: string) => {
    if (!text) return
    // Highlight the program name (curl, npm, pip…) at the very start.
    if (first) {
      const match = /^(\s*)([A-Za-z][\w.-]*)(?=\s)/.exec(text)
      if (match) {
        nodes.push(match[1])
        nodes.push(
          <span
            key={`cmd-${nodes.length}`}
            className="font-semibold text-sky-300"
          >
            {match[2]}
          </span>
        )
        text = text.slice(match[0].length)
      }
    }
    first = false
    if (text) nodes.push(text)
  }

  for (const match of code.matchAll(TOKEN)) {
    pushPlain(code.slice(last, match.index))
    first = false
    const group = match.slice(1).findIndex((value) => value !== undefined)
    nodes.push(
      <span key={`t-${match.index}`} className={CLASSES[group]}>
        {match[0]}
      </span>
    )
    last = match.index + match[0].length
  }
  pushPlain(code.slice(last))

  return <code className="text-zinc-100">{nodes}</code>
}

/** Same idea for manifest snippets (Gradle, Maven, .csproj, Package.swift). */
const MANIFEST_TOKEN =
  /("(?:[^"\\]|\\.)*"|'[^']*')|(<\/?[A-Za-z][\w.-]*|\/?>)|(\.?[A-Za-z_]\w*(?=\())|(\b[A-Za-z]+(?=:\s|=))/g

const MANIFEST_CLASSES = [
  "text-emerald-300", // strings
  "text-sky-300", // XML tags
  "text-violet-300", // implementation( / .package(
  "text-zinc-400", // url: / Include=
]

export function ManifestCode({ code }: { code: string }) {
  const nodes: ReactNode[] = []
  let last = 0
  for (const match of code.matchAll(MANIFEST_TOKEN)) {
    if (match.index > last) nodes.push(code.slice(last, match.index))
    const group = match.slice(1).findIndex((value) => value !== undefined)
    nodes.push(
      <span key={match.index} className={MANIFEST_CLASSES[group]}>
        {match[0]}
      </span>
    )
    last = match.index + match[0].length
  }
  if (last < code.length) nodes.push(code.slice(last))
  return <code className="text-zinc-100">{nodes}</code>
}
