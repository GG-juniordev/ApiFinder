import type { MetadataRoute } from "next"

import { getCatalog } from "@/lib/ai/catalog"
import { CATEGORY_INFO, categoryPath } from "@/lib/apis/categories"
import { GUIDES, guidePath } from "@/lib/guides"
import { LEGAL } from "@/lib/legal"
import { absoluteUrl } from "@/lib/site"

/**
 * sitemap.xml: marketing pages, guides, the directory, every category
 * landing page and every API detail page. The catalog is read with a cookie-less anon
 * client (public data, data-cached), and the file is regenerated daily.
 *
 * `lastModified` is only set where we know a real date (an API's creation
 * date, the legal documents' effective date): search engines ignore lastmod
 * that is always "now".
 */
export const revalidate = 86400

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const apis = await getCatalog().catch((error) => {
    // Never fail the build or the request: ship the static pages at least.
    console.error("[sitemap] catalog unavailable", error)
    return []
  })

  // The directory changes when an API is added.
  const newest = apis.reduce<string | undefined>(
    (latest, api) => (!latest || api.createdAt > latest ? api.createdAt : latest),
    undefined
  )
  const legalDate = new Date(LEGAL.effectiveDate)

  const pages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    {
      url: absoluteUrl("/explore"),
      ...(newest ? { lastModified: new Date(newest) } : {}),
      changeFrequency: "daily",
      priority: 0.9,
    },
    { url: absoluteUrl("/pricing"), changeFrequency: "monthly", priority: 0.7 },
    ...GUIDES.map((g) => ({
      url: absoluteUrl(guidePath(g.slug)),
      lastModified: new Date(g.updated),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: absoluteUrl("/privacy"),
      lastModified: legalDate,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: absoluteUrl("/terms"),
      lastModified: legalDate,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ]

  const categories: MetadataRoute.Sitemap = CATEGORY_INFO.map((c) => {
    const latest = apis
      .filter((api) => api.category === c.category)
      .reduce<string | undefined>(
        (max, api) => (!max || api.createdAt > max ? api.createdAt : max),
        undefined
      )
    return {
      url: absoluteUrl(categoryPath(c.category)),
      ...(latest ? { lastModified: new Date(latest) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.85,
    }
  })

  return [
    ...pages,
    ...categories,
    ...apis.map((api) => ({
      url: absoluteUrl(`/api/${api.slug}`),
      lastModified: new Date(api.createdAt),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ]
}
