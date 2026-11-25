// Fetches every API's OFFICIAL favicon into public/logos/<slug>.png (self-hosted).
//
// For each brand domain it gathers the official icon candidates (web app
// manifest icons, <link rel="icon"/"apple-touch-icon">, /apple-touch-icon.png,
// /favicon.ico, and Google's favicon cache), decodes them all in headless
// Chrome (PNG, ICO, SVG, WebP…), keeps the highest-resolution square one and
// exports a clean PNG (max 256×256). SVGs are rasterized, so no third-party
// SVG is ever served from our origin.
//
// Usage:
//   pnpm logos:fetch                      # all APIs
//   pnpm logos:fetch --only=github,jira   # refresh specific slugs
//   pnpm logos:fetch --deep               # also open sites in Chrome for low-res results
// A seed entry may set `iconUrl` to force a specific official asset.
// Env: CHROME_PATH (defaults to the standard Windows install path).
import { spawn } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

import { seedApis as core } from "../lib/apis/seed-data.ts"
import { seedApisExtra1 } from "../lib/apis/seed-data-extra-1.ts"
import { seedApisExtra2 } from "../lib/apis/seed-data-extra-2.ts"

const OUT_DIR = fileURLToPath(new URL("../public/logos/", import.meta.url))
const REPORT = fileURLToPath(
  new URL("./logos-report.json", import.meta.url)
)
const MAX_SIZE = 256
const LOW_RES = 96
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

const only = process.argv
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",")
const deep = process.argv.includes("--deep")
const apis = [...core, ...seedApisExtra1, ...seedApisExtra2].filter(
  (api) => !only || only.includes(api.slug)
)

/* ------------------------------- networking ------------------------------ */

async function get(url, { timeout = 12000, maxBytes = 3_000_000 } = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "user-agent": UA, accept: "*/*" },
    })
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length === 0 || buf.length > maxBytes) return null
    return { url: res.url, type: res.headers.get("content-type") ?? "", buf }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const attr = (tag, name) =>
  tag.match(new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1] ??
  tag.match(new RegExp(`${name}\\s*=\\s*([^\\s>]+)`, "i"))?.[1]

/** All official icon candidates for a domain, best-guess first. */
async function candidatesFor(domain, iconUrl) {
  const list = []
  const add = (url, source) => {
    if (url && !list.some((c) => c.url === url)) list.push({ url, source })
  }

  if (iconUrl) add(iconUrl, "override")
  const home = await get(`https://${domain}`, { maxBytes: 2_000_000 })
  const base = home?.url ?? `https://${domain}/`
  if (home && /html/i.test(home.type)) {
    const html = home.buf.toString("utf8")
    for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
      const rel = (attr(tag, "rel") ?? "").toLowerCase()
      const href = attr(tag, "href")
      if (!href) continue
      const abs = new URL(href.replaceAll("&amp;", "&"), base).href
      if (rel.includes("manifest")) {
        const manifest = await get(abs)
        try {
          const json = JSON.parse(manifest.buf.toString("utf8"))
          for (const icon of json.icons ?? []) {
            if (
              /monochrome/.test(icon.purpose ?? "") &&
              !/any/.test(icon.purpose ?? "")
            )
              continue
            add(
              new URL(icon.src, manifest.url).href,
              /maskable/.test(icon.purpose ?? "")
                ? "manifest-maskable"
                : "manifest"
            )
          }
        } catch {}
      } else if (rel.includes("icon") && !rel.includes("mask-icon")) {
        add(abs, rel.includes("apple") ? "apple-touch-icon" : "link-icon")
      }
    }
  }
  const origin = new URL(base).origin
  // Conventional locations many sites serve without declaring them in <head>.
  for (const path of [
    "/manifest.json",
    "/site.webmanifest",
    "/manifest.webmanifest",
  ]) {
    if (list.some((c) => c.source === "manifest")) break
    const manifest = await get(origin + path)
    try {
      const json = JSON.parse(manifest.buf.toString("utf8"))
      for (const icon of json.icons ?? []) {
        if (
          /monochrome/.test(icon.purpose ?? "") &&
          !/any/.test(icon.purpose ?? "")
        )
          continue
        add(
          new URL(icon.src, manifest.url).href,
          /maskable/.test(icon.purpose ?? "") ? "manifest-maskable" : "manifest"
        )
      }
    } catch {}
  }
  for (const path of [
    "/favicon.svg",
    "/icon.svg",
    "/android-chrome-512x512.png",
    "/android-chrome-192x192.png",
    "/apple-touch-icon-180x180.png",
    "/apple-touch-icon-precomposed.png",
    "/favicon-196x196.png",
    "/icon-512.png",
    "/icon-192.png",
  ]) {
    add(origin + path, path.endsWith(".svg") ? "link-icon" : "apple-touch-icon")
  }
  add(`${origin}/apple-touch-icon.png`, "apple-touch-icon")
  add(`${origin}/favicon.ico`, "favicon.ico")
  add(
    `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${domain}&size=256`,
    "google-favicon-cache"
  )
  return list
}

/* --------------------------- Chrome as decoder --------------------------- */

const chromePath =
  process.env.CHROME_PATH ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe"
if (!existsSync(chromePath)) {
  console.error(`Chrome not found at ${chromePath}. Set CHROME_PATH.`)
  process.exit(1)
}
const port = 9400 + Math.floor(Math.random() * 400)
const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "logos-"))}`,
  "about:blank",
])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let page
for (let i = 0; i < 80 && !page; i++) {
  try {
    page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(
      (t) => t.type === "page"
    )
  } catch {}
  if (!page) await sleep(200)
}
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener("open", r))
let msgId = 0
const pending = new Map()
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data)
  if (pending.has(msg.id)) {
    pending.get(msg.id)(msg)
    pending.delete(msg.id)
  }
})
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++msgId
    pending.set(id, resolve)
    ws.send(JSON.stringify({ id, method, params }))
  })
const evaluate = (expression) =>
  new Promise((resolve) => {
    const id = ++msgId
    pending.set(id, (msg) => resolve(msg.result?.result?.value))
    ws.send(
      JSON.stringify({
        id,
        method: "Runtime.evaluate",
        params: { expression, awaitPromise: true, returnByValue: true },
      })
    )
  })

/** Decode any image format; returns { w, h, vector, png } or null. */
async function decode(file, round = false) {
  if (file.dataUrl)
    file = {
      type: file.dataUrl.slice(5, file.dataUrl.indexOf(";")),
      buf: Buffer.from(file.dataUrl.split(",")[1] ?? "", "base64"),
    }
  const head = file.buf
    .subarray(0, 300)
    .toString("utf8")
    .trimStart()
    .toLowerCase()
  const isSvg =
    /svg/.test(file.type) ||
    head.startsWith("<svg") ||
    (head.startsWith("<?xml") && head.includes("<svg"))
  const mime = isSvg
    ? "image/svg+xml"
    : file.type.split(";")[0] || "application/octet-stream"
  const dataUrl = `data:${mime};base64,${file.buf.toString("base64")}`
  return evaluate(`(async () => {
    const img = new Image()
    img.src = ${JSON.stringify(dataUrl)}
    try { await img.decode() } catch { return null }
    const vector = ${isSvg}
    let w = img.naturalWidth, h = img.naturalHeight
    if (!vector && (w < 16 || h < 16)) return null
    if (vector && (!w || !h)) { w = h = ${MAX_SIZE} }
    // Size of the exported square: vectors render at full size; rasters never upscale.
    const side = vector ? ${MAX_SIZE} : Math.min(${MAX_SIZE}, Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = side
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    if (${round}) { ctx.beginPath(); ctx.roundRect(0, 0, side, side, side * 0.225); ctx.clip() }
    const scale = Math.min(side / w, side / h)
    const dw = w * scale, dh = h * scale
    ctx.drawImage(img, (side - dw) / 2, (side - dh) / 2, dw, dh)
    // Reject fully transparent results (broken or blank icons).
    const px = ctx.getImageData(0, 0, side, side).data
    let opaque = 0
    for (let i = 3; i < px.length; i += 16) if (px[i] > 16) opaque++
    if (opaque < 8) return null
    return { w: img.naturalWidth || w, h: img.naturalHeight || h, vector, png: canvas.toDataURL('image/png') }
  })()`)
}

/* --------------------------------- main ---------------------------------- */

const SOURCE_RANK = {
  override: 6,
  "browser-manifest": 5,
  manifest: 4,
  "apple-touch-icon": 3,
  "link-icon": 2,
  "manifest-maskable": 1,
  "favicon.ico": 1,
  "google-favicon-cache": 0,
}

function better(a, b) {
  return !a ? b : !b ? a : b.score > a.score ? b : a
}

async function scoreCandidate(candidate, file) {
  // App Store artwork is a full-bleed square: give it the app-icon corner radius.
  const img = await decode(file, /mzstatic\.com/.test(candidate.url))
  if (!img) return null
  const ratio = Math.max(img.w, img.h) / Math.min(img.w, img.h)
  if (!img.vector && ratio > 1.25) return null // wordmarks / banners, not icons
  const resolution = img.vector ? 512 : Math.min(img.w, img.h)
  const score =
    Math.min(resolution, 512) * 10 + (SOURCE_RANK[candidate.source] ?? 0)
  return { ...candidate, ...img, resolution, score }
}

/** Open the real site in Chrome (JS-rendered heads, bot checks) and read its icons in-page. */
async function resolveInBrowser(api) {
  await send("Page.navigate", { url: `https://${api.domain}` })
  await sleep(7000)
  const found = await evaluate(`(async () => {
    const toDataUrl = (blob) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob) })
    const list = [...document.querySelectorAll('link[rel]')]
      .filter((l) => /icon/i.test(l.rel) && !/mask-icon/i.test(l.rel))
      .map((l) => ({ url: l.href, source: /apple/i.test(l.rel) ? 'apple-touch-icon' : 'link-icon' }))
    const m = document.querySelector('link[rel=manifest]')
    if (m) { try { const j = await (await fetch(m.href)).json(); for (const i of j.icons || []) if (!/monochrome/.test(i.purpose || '') || /any/.test(i.purpose || '')) list.push({ url: new URL(i.src, m.href).href, source: 'browser-manifest' }) } catch {} }
    const out = []
    for (const c of list.slice(0, 16)) {
      try { const r = await fetch(c.url); if (r.ok) { out.push({ ...c, dataUrl: await toDataUrl(await r.blob()) }); continue } } catch {}
      out.push(c)
    }
    return out
  })()`)
  await send("Page.navigate", { url: "about:blank" })
  await sleep(300)
  let best = null
  for (const candidate of found ?? []) {
    const file = candidate.dataUrl ? candidate : await get(candidate.url)
    if (file) best = better(best, await scoreCandidate(candidate, file))
  }
  return best
}

/** Official sibling hosts (dashboards/docs often declare better icons). */
function siblingDomains(domain) {
  const base = domain.replace(/^www\./, "")
  if (base.split(".").length > 2) return [] // already a product subdomain
  return ["www.", "app.", "dashboard.", "console.", "docs.", "cloud."]
    .map((prefix) => prefix + base)
    .filter((d) => d !== domain)
}

async function resolve(api) {
  let best = await resolveDomain(api, api.domain, api.iconUrl)
  if (!best || best.resolution < LOW_RES) {
    for (const sibling of siblingDomains(api.domain)) {
      best = better(best, await resolveDomain(api, sibling))
      if (best && best.resolution >= 180) break
    }
  }
  return best
}

async function resolveDomain(api, domain, iconUrl) {
  const candidates = await candidatesFor(domain, iconUrl)
  let best = null
  for (const candidate of candidates.slice(0, 28)) {
    const file = await get(candidate.url)
    if (file) best = better(best, await scoreCandidate(candidate, file))
  }
  return best
}

mkdirSync(OUT_DIR, { recursive: true })
const previousReport = existsSync(REPORT)
  ? JSON.parse(readFileSync(REPORT, "utf8"))
  : []
const report = []
const queue = [...apis]
const deepQueue = []
async function worker() {
  while (queue.length) {
    const api = queue.shift()
    let best = await resolve(api)
    if (deep && (!best || best.resolution < LOW_RES))
      deepQueue.push([api, best])
    if (!best) {
      report.push({
        slug: api.slug,
        domain: api.domain,
        error: "no usable icon",
      })
      console.log(`✗ ${api.slug.padEnd(26)} ${api.domain}  no usable icon`)
      continue
    }
    const previous = previousReport.find((r) => r.slug === api.slug)
    if (
      previous &&
      !previous.error &&
      previous.resolution > best.resolution &&
      existsSync(join(OUT_DIR, `${api.slug}.png`))
    ) {
      report.push(previous)
      console.log(
        `= ${api.slug.padEnd(26)} kept existing ${previous.size} (new ${best.resolution}px)`
      )
      continue
    }
    writeFileSync(
      join(OUT_DIR, `${api.slug}.png`),
      Buffer.from(best.png.split(",")[1], "base64")
    )
    const res = best.vector ? "vector" : `${best.w}x${best.h}`
    report.push({
      slug: api.slug,
      domain: api.domain,
      source: best.source,
      url: best.url,
      resolution: best.resolution,
      size: res,
    })
    console.log(
      `${best.resolution < LOW_RES ? "!" : "✓"} ${api.slug.padEnd(26)} ${res.padEnd(9)} ${best.source}`
    )
  }
}
// Decoding goes through one page, so run fetches concurrently but keep it modest.
await Promise.all(Array.from({ length: 6 }, worker))

// Deep pass: one site at a time in the shared Chrome page.
for (const [api, previous] of deepQueue) {
  const found = await resolveInBrowser(api).catch(() => null)
  const best = better(previous, found)
  if (!best || best === previous) {
    console.log(`  deep ${api.slug.padEnd(21)} no improvement`)
    continue
  }
  writeFileSync(
    join(OUT_DIR, `${api.slug}.png`),
    Buffer.from(best.png.split(",")[1], "base64")
  )
  const res = best.vector ? "vector" : `${best.w}x${best.h}`
  const i = report.findIndex((r) => r.slug === api.slug)
  report[i] = {
    slug: api.slug,
    domain: api.domain,
    source: best.source,
    url: best.url,
    resolution: best.resolution,
    size: res,
  }
  console.log(`  deep ${api.slug.padEnd(21)} ${res.padEnd(9)} ${best.source}`)
}

report.sort((a, b) => a.slug.localeCompare(b.slug))
let merged = report
if (only && existsSync(REPORT)) {
  const previous = JSON.parse(readFileSync(REPORT, "utf8"))
  merged = [...previous.filter((r) => !only.includes(r.slug)), ...report]
}
merged.sort((a, b) => a.slug.localeCompare(b.slug))
writeFileSync(REPORT, JSON.stringify(merged, null, 2))
const low = report.filter((r) => r.error || r.resolution < LOW_RES)
console.log(
  `\n${report.length - low.length}/${report.length} logos at ≥${LOW_RES}px.`
)
if (low.length)
  console.log(
    "Needs attention:",
    low.map((r) => `${r.slug}(${r.size ?? r.error})`).join(", ")
  )

ws.close()
chrome.kill()
process.exit(0)
