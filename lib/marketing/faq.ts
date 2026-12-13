import { EXPLORER_DAILY_MESSAGES, PRO_DAILY_MESSAGES } from "@/lib/pricing"
import { CATALOG_SIZE_LABEL } from "@/lib/marketing/showcase"

/**
 * Landing page FAQ. Rendered by components/marketing/faq-accordion.tsx and
 * emitted verbatim as FAQPage structured data on "/", so the text must match
 * what visitors see.
 */
export const LANDING_FAQ = [
  {
    question: "What is API Finder?",
    answer: `API Finder is a developer API directory with a built-in AI Solutions Architect. Browse ${CATALOG_SIZE_LABEL} curated APIs by category, protocol, language and pricing, open each provider's API key page in one click, and get a recommended stack for your project.`,
  },
  {
    question: "How does the AI Agent Skills .zip work?",
    answer:
      "Pick your APIs (or let the AI Architect pick them from your chat), then download one .zip. It contains a Claude Code skill per API (.claude/skills/<api>/SKILL.md), Cursor and Windsurf rules, MCP server configs for the APIs that publish official servers, a combined .env.example and a setup README. Unzip it at your repo root and your coding agent knows how to install, authenticate and use every API in your stack.",
  },
  {
    question: "How do I get a Cursor MCP config for an API?",
    answer:
      "Add the API to a Project Stack in the AI Architect and download the Agent Skills .zip with Cursor selected. It includes .cursor/mcp.json with the provider's official MCP server (on Pro) and a rule per API in .cursor/rules/. Unzip it at your repo root and enable the servers in Cursor's MCP settings. The Cursor & Claude Code setup guide shows the exact file formats.",
  },
  {
    question: "How do I add an API to Claude Code as a skill?",
    answer:
      "Export the same .zip for Claude Code. Each API becomes .claude/skills/<api>/SKILL.md, with its install command, authentication, API key link and docs, and .mcp.json registers the official MCP servers (on Pro). Unzip it at your repo root: Claude Code loads the skills automatically, and /skills lists them.",
  },
  {
    question: "Is API Finder free?",
    answer: `Yes. Browsing the directory, API key links and SDK snippets are free forever, and the Explorer plan includes ${EXPLORER_DAILY_MESSAGES} AI Architect messages a day with no credit card. Pro raises that to ${PRO_DAILY_MESSAGES} messages a day and adds a stronger model and MCP configs in your skills bundle.`,
  },
  {
    question: "How do the direct “Get API Key” links work?",
    answer:
      "Every listing links straight to the page where the provider issues keys, such as Stripe's API keys dashboard or OpenAI's API key settings, so you skip hunting through docs and sign-up flows.",
  },
  {
    question: "Which coding agents and MCP servers are supported?",
    answer:
      "Skills bundles and setup prompts are built for Claude Code, Cursor and Windsurf. MCP configs only include official servers from the MCP Registry, published by the API provider itself, such as Stripe, Supabase and GitHub. Nothing is invented.",
  },
  {
    question: "Can I submit my own API?",
    answer:
      "Yes. Create a free account and use Submit an API to send your API's docs, key page, pricing and supported languages. Submissions are reviewed before they're listed in the directory.",
  },
] as const
