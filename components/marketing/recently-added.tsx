import { JustLaunched } from "@/components/explore/just-launched"
import { DEFAULT_FILTERS, exploreHref } from "@/lib/apis/filters"
import { getJustLaunchedApis } from "@/lib/apis/queries"

/**
 * Landing-page strip of APIs added in the last NEW_API_DAYS days, so newly
 * approved submissions get front-page visibility. Cached catalog read
 * (tagged: an approval refreshes it); renders nothing when nothing is new.
 */
export async function RecentlyAdded() {
  const apis = await getJustLaunchedApis(4)
  if (apis.length === 0) return null
  return (
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-16">
      <JustLaunched
        apis={apis}
        title="Recently added"
        viewAll={{ href: exploreHref(DEFAULT_FILTERS, { new: true }), label: "Browse new APIs" }}
      />
    </div>
  )
}
