import type { MetadataRoute } from "next"

import { getCatalog } from "@/lib/ai/catalog"
import { absoluteUrl } from "@/lib/site"

/**
 * sitemap.xml: marketing pages, the public directory and every API detail
 * page. The catalog is read with a cookie-less anon client (public data),
 * and the file is regenerated daily.
 */
export const revalidate = 86400

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const apis = await getCatalog()

  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/explore"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/pricing"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly", priority: 0.2 },
  ]

  return [
    ...pages,
    ...apis.map((api) => ({
      url: absoluteUrl(`/api/${api.slug}`),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ]
}
