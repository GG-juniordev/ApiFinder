import { Skeleton } from "@/components/ui/skeleton"

/** Checkout skeleton: plan and billing choices, then the order summary. */
export default function CheckoutLoading() {
  return (
    <div role="status" className="mx-auto max-w-5xl px-4 pt-8 pb-24 sm:px-6 sm:pt-10">
      <span className="sr-only">Loading checkout…</span>
      <Skeleton className="h-4 w-28" />
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-14">
        <div>
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="mt-3 h-4 w-96 max-w-full" />
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        </div>
        <Skeleton className="h-[26rem] rounded-2xl" />
      </div>
    </div>
  )
}
