import { getCatalog } from "@/lib/ai/catalog"
import { llmsTxt, textResponse } from "@/lib/seo/llms"

/** https://apifinder.app/llms.txt: Markdown summary for AI assistants. */
export const revalidate = 86400

export async function GET() {
  const entries = await getCatalog().catch(() => [])
  return textResponse(llmsTxt(entries))
}
