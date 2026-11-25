"use client"

import { isValidElement, memo, type ReactNode } from "react"
import ReactMarkdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

import { CodeBlock } from "@/components/ai/code-block"

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  if (isValidElement<{ children?: ReactNode }>(node))
    return textOf(node.props.children)
  return ""
}

const components: Components = {
  // Fenced blocks: take the inner <code> element's language and text.
  pre({ children }) {
    const child = Array.isArray(children) ? children[0] : children
    if (isValidElement<{ className?: string; children?: ReactNode }>(child)) {
      const language = /language-([\w+#.-]+)/.exec(child.props.className ?? "")?.[1]
      return (
        <CodeBlock
          code={textOf(child.props.children).replace(/\n$/, "")}
          language={language}
        />
      )
    }
    return <pre>{children}</pre>
  },
  code({ className, children }) {
    return (
      <code
        className={
          className ??
          "rounded-md bg-muted px-1.5 py-0.5 font-display text-[0.85em] text-foreground"
        }
      >
        {children}
      </code>
    )
  },
  a({ href, children }) {
    const external = href?.startsWith("http")
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="font-medium text-sky-700 underline decoration-sky-500/40 underline-offset-2 hover:decoration-sky-500 dark:text-sky-300"
      >
        {children}
      </a>
    )
  },
  table({ children }) {
    return (
      <div className="my-3 overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">{children}</table>
      </div>
    )
  },
}

/**
 * Chat Markdown (GFM: tables, task lists, strikethrough). Raw HTML is not
 * rendered, so model output can't inject markup.
 */
export const Markdown = memo(function Markdown({ text }: { text: string }) {
  return (
    <div className="ai-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  )
})
