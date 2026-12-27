"use client"

import { useDeferredValue, useMemo, useState, useTransition, type ReactNode } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowUpRight, ChevronDown, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { ApiLogo } from "@/components/app/api-logo"
import { buttonClass, inputClass, RelativeTime, Switch } from "@/components/admin/admin-ui"
import { ApiFormSheet, type ApiFormMode } from "@/components/admin/api-form-sheet"
import { Modal } from "@/components/ui/modal"
import { createApi, deleteApi, setApiFlag, updateApi } from "@/lib/admin/actions"
import {
  CATALOG_SORTS,
  DEFAULT_VIEW,
  matchesFilters,
  matchesPlacement,
  parseCatalogView,
  PLACEMENTS,
  sortApis,
  writeCatalogView,
  type CatalogSort,
  type CatalogView,
  type Placement,
} from "@/lib/admin/catalog-view"
import { toApiInput, type AdminApi } from "@/lib/admin/schemas"
import { CATEGORIES, PRICING } from "@/lib/apis/constants"
import { cn } from "@/lib/utils"

const PAGE = 60
const nf = new Intl.NumberFormat("en")

export function CatalogPanel({ apis }: { apis: AdminApi[] }) {
  const searchParams = useSearchParams()
  const [query, setQuery] = useState("")
  // Seeded from the URL, so filters survive a refresh and switching tabs.
  const [view, setView] = useState<CatalogView>(() => parseCatalogView(searchParams))
  const [limit, setLimit] = useState(PAGE)
  const [form, setForm] = useState<{ mode: ApiFormMode; api: AdminApi | null } | null>(null)
  const [deleting, setDeleting] = useState<AdminApi | null>(null)
  const q = useDeferredValue(query.trim().toLowerCase())

  function updateView(patch: Partial<CatalogView>) {
    const next = { ...view, ...patch }
    setView(next)
    setLimit(PAGE)
    // Same approach as the tabs: shareable URL, no server round trip.
    const url = new URL(window.location.href)
    writeCatalogView(url.searchParams, next)
    window.history.replaceState(null, "", url)
  }

  const { counts, filtered } = useMemo(() => {
    const matching = apis.filter((a) => matchesFilters(a, view, q))
    return {
      // Counted within the other filters, so a pill's number is what it will show.
      counts: Object.fromEntries(
        PLACEMENTS.map(({ value }) => [value, matching.filter((a) => matchesPlacement(a, value)).length])
      ) as Record<Placement, number>,
      filtered: sortApis(
        matching.filter((a) => matchesPlacement(a, view.placement)),
        view.sort
      ),
    }
  }, [apis, view, q])

  const isFiltered =
    query.trim() !== "" || view.placement !== "all" || view.category !== "" || view.pricing !== ""

  function clearFilters() {
    setQuery("")
    updateView({ ...DEFAULT_VIEW, sort: view.sort })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(PAGE)
            }}
            placeholder={`Search ${apis.length} APIs by name, slug or tagline`}
            aria-label="Search APIs"
            className={cn(inputClass, "pl-9")}
          />
        </div>
        <button type="button" onClick={() => setForm({ mode: "create", api: null })} className={cn(buttonClass.primary, "h-10")}>
          <Plus aria-hidden="true" className="size-4" />
          Add API
        </button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by placement" className="flex flex-wrap gap-1.5">
          {PLACEMENTS.map(({ value, label }) => {
            const active = view.placement === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => updateView({ placement: value })}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  !active && "border-border text-muted-foreground hover:text-foreground",
                  // Matches the row switches: sky for featured, amber for sponsored.
                  active &&
                    (value === "sponsored"
                      ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      : "border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300")
                )}
              >
                {label}
                <span className="text-[11px] tabular-nums opacity-70">{counts[value]}</span>
              </button>
            )
          })}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <FilterSelect
            label="Category"
            value={view.category}
            onChange={(v) => updateView({ category: v as CatalogView["category"] })}
            className="sm:w-44"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </FilterSelect>
          <FilterSelect
            label="Pricing"
            value={view.pricing}
            onChange={(v) => updateView({ pricing: v as CatalogView["pricing"] })}
            className="sm:w-34"
          >
            <option value="">Any pricing</option>
            {PRICING.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </FilterSelect>
          <FilterSelect
            label="Sort by"
            value={view.sort}
            onChange={(v) => updateView({ sort: v as CatalogSort })}
            className="col-span-2 sm:w-38"
          >
            {CATALOG_SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </FilterSelect>
        </div>
      </div>

      <div className="flex min-h-5 items-center gap-3 text-xs text-muted-foreground">
        <p role="status" className="tabular-nums">
          {filtered.length === apis.length ? `${apis.length} APIs` : `${filtered.length} of ${apis.length} APIs`}
        </p>
        {isFiltered && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-sm font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-12 text-center text-sm text-muted-foreground">
          {view.placement !== "all" && !apis.some((a) => matchesPlacement(a, view.placement))
            ? `No ${view.placement} APIs yet. Turn on the ${view.placement === "featured" ? "Featured" : "Sponsored"} switch on any API to add one.`
            : "No APIs match. Try another search or filter."}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {filtered.slice(0, limit).map((api) => (
            <CatalogRow
              // Re-seed the optimistic switches when server data changes (e.g. edited in the form).
              key={`${api.id}:${api.isFeatured}:${api.isSponsored}`}
              api={api}
              sort={view.sort}
              onEdit={() => setForm({ mode: "edit", api })}
              onDelete={() => setDeleting(api)}
            />
          ))}
        </ul>
      )}
      {filtered.length > limit && (
        <button type="button" onClick={() => setLimit((n) => n + PAGE)} className={cn(buttonClass.secondary, "w-full")}>
          Show more ({filtered.length - limit} left)
        </button>
      )}

      <ApiFormSheet
        open={form !== null}
        onOpenChange={(open) => !open && setForm(null)}
        mode={form?.mode ?? "create"}
        initial={toApiInput(form?.api ?? undefined)}
        onSubmit={(values) => (form?.api ? updateApi(form.api.id, values) : createApi(values))}
      />
      <DeleteModal api={deleting} onClose={() => setDeleting(null)} />
    </div>
  )
}

/** Native select with a chevron that lines up with the other inputs. */
function FilterSelect({
  label,
  value,
  onChange,
  className,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputClass, "h-9 cursor-pointer appearance-none truncate pr-8")}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}

/**
 * The value a row is sorted by, when it isn't already visible (the name is).
 * Never truncated: the details before it shrink first.
 */
function SortValue({ api, sort }: { api: AdminApi; sort: CatalogSort }) {
  if (sort === "newest" || sort === "oldest") {
    return (
      <span className="shrink-0 whitespace-pre">
        {" · Added "}
        <RelativeTime iso={api.createdAt} />
      </span>
    )
  }
  if (sort === "saves" || sort === "saves-asc") {
    return (
      <span className="shrink-0 whitespace-pre tabular-nums">
        {` · ${nf.format(api.popularityScore)} ${api.popularityScore === 1 ? "save" : "saves"}`}
      </span>
    )
  }
  return null
}

function CatalogRow({
  api,
  sort,
  onEdit,
  onDelete,
}: {
  api: AdminApi
  sort: CatalogSort
  onEdit: () => void
  onDelete: () => void
}) {
  // Optimistic flags: flip instantly, roll back if the server says no.
  const [featured, setFeatured] = useState(api.isFeatured)
  const [sponsored, setSponsored] = useState(api.isSponsored)
  const [pending, startTransition] = useTransition()

  function toggle(flag: "isFeatured" | "isSponsored", value: boolean) {
    const set = flag === "isFeatured" ? setFeatured : setSponsored
    set(value)
    startTransition(async () => {
      const result = await setApiFlag(api.id, flag, value)
      if (!result.ok) {
        set(!value)
        toast.error(result.error)
      } else {
        toast.success(`${api.name} ${value ? "is now" : "is no longer"} ${flag === "isFeatured" ? "featured" : "sponsored"}`)
      }
    })
  }

  return (
    <li className="flex flex-col gap-3 px-3.5 py-3 sm:flex-row sm:items-center sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <ApiLogo name={api.name} logoUrl={api.logoUrl} className="size-9" />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <span className="truncate">{api.name}</span>
            <Link
              href={`/api/${api.slug}`}
              target="_blank"
              aria-label={`Open ${api.name} page`}
              className="shrink-0 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </p>
          <p className="flex text-xs text-muted-foreground">
            <span className="truncate">
              <span className="font-display">{api.slug}</span> · {api.category} · {api.pricing}
            </span>
            <SortValue api={api} sort={sort} />
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch checked={featured} onChange={(v) => toggle("isFeatured", v)} label={`Featured: ${api.name}`} disabled={pending} />
            Featured
          </span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch checked={sponsored} onChange={(v) => toggle("isSponsored", v)} label={`Sponsored: ${api.name}`} disabled={pending} tone="amber" />
            Sponsored
          </span>
        </div>
        <div className="flex items-center">
          <button type="button" onClick={onEdit} aria-label={`Edit ${api.name}`} className={buttonClass.icon}>
            <Pencil aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${api.name}`}
            className={cn(buttonClass.icon, "hover:bg-destructive/10 hover:text-destructive")}
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </li>
  )
}

function DeleteModal({ api, onClose }: { api: AdminApi | null; onClose: () => void }) {
  const [pending, startTransition] = useTransition()

  function remove() {
    if (!api) return
    startTransition(async () => {
      const result = await deleteApi(api.id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(`Deleted ${api.name}`)
      onClose()
    })
  }

  return (
    <Modal
      open={api !== null}
      onOpenChange={(open) => !open && onClose()}
      title={`Delete ${api?.name ?? "API"}?`}
      description={`This removes /api/${api?.slug ?? ""} from the directory and from every user's saved list. It can't be undone.`}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonClass.ghost} disabled={pending}>
            Cancel
          </button>
          <button type="button" onClick={remove} className={buttonClass.danger} disabled={pending}>
            {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            Delete API
          </button>
        </>
      }
    />
  )
}
