/**
 * Structured data as a native <script type="application/ld+json"> (the
 * Next.js-recommended approach). `<` is escaped so no string in the data can
 * close the script tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  )
}
