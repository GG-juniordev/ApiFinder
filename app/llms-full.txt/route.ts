import { getCatalog } from "@/lib/ai/catalog"
import { llmsFullTxt, textResponse } from "@/lib/seo/llms"

/** https://apifinder.app/llms-full.txt: every catalog API, one per line. */
export const revalidate = 86400

export async function GET() {
  const entries = await getCatalog().catch(() => [])
  return textResponse(llmsFullTxt(entries))
}
