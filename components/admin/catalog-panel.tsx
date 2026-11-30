"use client"

import { useDeferredValue, useMemo, useState, useTransition } from "react"
import Link from "next/link"
import { ArrowUpRight, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { ApiLogo } from "@/components/app/api-logo"
import { buttonClass, inputClass, Switch } from "@/components/admin/admin-ui"
import { ApiFormSheet, type ApiFormMode } from "@/components/admin/api-form-sheet"
import { Modal } from "@/components/ui/modal"
import { createApi, deleteApi, setApiFlag, updateApi } from "@/lib/admin/actions"
import { toApiInput, type AdminApi } from "@/lib/admin/schemas"
import { CATEGORIES, PRICING } from "@/lib/apis/constants"
import { cn } from "@/lib/utils"

const PAGE = 60

export function CatalogPanel({ apis }: { apis: AdminApi[] }) {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const [pricing, setPricing] = useState("")
  const [limit, setLimit] = useState(PAGE)
  const [form, setForm] = useState<{ mode: ApiFormMode; api: AdminApi | null } | null>(null)
  const [deleting, setDeleting] = useState<AdminApi | null>(null)
  const q = useDeferredValue(query.trim().toLowerCase())

  const filtered = useMemo(
    () =>
      apis.filter(
        (a) =>
          (!category || a.category === category) &&
          (!pricing || a.pricing === pricing) &&
          (!q || a.name.toLowerCase().includes(q) || a.slug.includes(q) || a.tagline.toLowerCase().includes(q))
      ),
    [apis, category, pricing, q]
  )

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
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className={cn(inputClass, "sm:w-44")}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select aria-label="Pricing" value={pricing} onChange={(e) => setPricing(e.target.value)} className={cn(inputClass, "sm:w-32")}>
            <option value="">Any pricing</option>
            {PRICING.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
        <button type="button" onClick={() => setForm({ mode: "create", api: null })} className={cn(buttonClass.primary, "h-10")}>
          <Plus aria-hidden="true" className="size-4" />
          Add API
        </button>
      </div>

      <p className="text-xs text-muted-foreground tabular-nums">
        {filtered.length === apis.length ? `${apis.length} APIs` : `${filtered.length} of ${apis.length} APIs`}
      </p>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-12 text-center text-sm text-muted-foreground">
          No APIs match. Try another search or filter.
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {filtered.slice(0, limit).map((api) => (
            <CatalogRow
              // Re-seed the optimistic switches when server data changes (e.g. edited in the form).
              key={`${api.id}:${api.isFeatured}:${api.isSponsored}`}
              api={api}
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

function CatalogRow({ api, onEdit, onDelete }: { api: AdminApi; onEdit: () => void; onDelete: () => void }) {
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
          <p className="truncate text-xs text-muted-foreground">
            <span className="font-display">{api.slug}</span> · {api.category} · {api.pricing}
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
