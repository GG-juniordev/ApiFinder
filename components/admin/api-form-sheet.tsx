"use client"

import { useState, useTransition, type FormEvent } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { ApiLogo } from "@/components/app/api-logo"
import { buttonClass, Field, inputClass, reviewToast, Switch } from "@/components/admin/admin-ui"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { fieldErrors } from "@/lib/account/schemas"
import type { AdminResult, ApiField, ApiInput } from "@/lib/admin/schemas"
import { apiInputSchema, slugify } from "@/lib/admin/schemas"
import { AUTH_TYPES, CATEGORIES, LANGUAGES, PRICING, PROTOCOLS } from "@/lib/apis/constants"
import { marketingFonts } from "@/lib/marketing/fonts"
import { cn } from "@/lib/utils"

export type ApiFormMode = "create" | "edit" | "approve"

const COPY: Record<ApiFormMode, { title: string; description: string; submit: string; pending: string }> = {
  create: {
    title: "Add a new API",
    description: "Published to the directory as soon as you save.",
    submit: "Create API",
    pending: "Creating…",
  },
  edit: {
    title: "Edit API",
    description: "Changes go live on /explore and the API's page right away.",
    submit: "Save changes",
    pending: "Saving…",
  },
  approve: {
    title: "Edit & approve",
    description: "Tweak the submission, then publish it to the catalog.",
    submit: "Approve & publish",
    pending: "Publishing…",
  },
}

/**
 * Slide-over form for an API: create, edit, or review a submission before
 * publishing. Validated client-side with the same schema the Server Action
 * re-checks; server field errors are shown inline too.
 */
export function ApiFormSheet({
  open,
  onOpenChange,
  mode,
  initial,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: ApiFormMode
  initial: ApiInput
  onSubmit: (values: ApiInput) => Promise<AdminResult<{ slug: string; emailSent?: boolean }>>
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn(marketingFonts, "w-full gap-0 p-0 font-text sm:max-w-xl")}
      >
        {/* Re-mounted per opening so the form starts from `initial`. */}
        {open && <ApiForm mode={mode} initial={initial} onSubmit={onSubmit} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  )
}

function ApiForm({
  mode,
  initial,
  onSubmit,
  onDone,
}: {
  mode: ApiFormMode
  initial: ApiInput
  onSubmit: (values: ApiInput) => Promise<AdminResult<{ slug: string; emailSent?: boolean }>>
  onDone: () => void
}) {
  const [values, setValues] = useState<ApiInput>(initial)
  const [errors, setErrors] = useState<Partial<Record<ApiField, string>>>({})
  const [pending, startTransition] = useTransition()
  const copy = COPY[mode]

  function set<K extends ApiField>(key: K, value: ApiInput[K]) {
    setValues((v) => ({ ...v, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = apiInputSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(fieldErrors<ApiField>(parsed.error))
      toast.error("Check the highlighted fields.")
      return
    }
    startTransition(async () => {
      const result = await onSubmit(values)
      if (!result.ok) {
        setErrors(result.fields ?? {})
        toast.error(result.error)
        return
      }
      if (mode === "approve") {
        reviewToast("approved", { slug: result.data.slug, emailSent: result.data.emailSent ?? false })
      } else {
        toast.success(mode === "create" ? `Created /api/${result.data.slug}` : "Changes saved")
      }
      onDone()
    })
  }

  const err = (k: ApiField) => errors[k]
  const aria = (k: ApiField) =>
    errors[k] ? { "aria-invalid": true as const, "aria-describedby": `af-${k}-error` } : {}

  return (
    <form onSubmit={submit} noValidate className="flex h-full min-h-0 flex-col">
      <SheetHeader className="border-b px-5 py-4">
        <SheetTitle className="font-display text-base">{copy.title}</SheetTitle>
        <SheetDescription>{copy.description}</SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-5">
        {/* Basics */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <ApiLogo name={values.name || "API"} logoUrl={values.logoUrl || null} className="size-12" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-semibold">{values.name || "Untitled API"}</p>
              <p className="truncate font-display text-xs text-muted-foreground">
                /api/{values.slug || slugify(values.name || "untitled")}
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="af-name" label="Name" error={err("name")}>
              <input id="af-name" className={inputClass} value={values.name} onChange={(e) => set("name", e.target.value)} {...aria("name")} />
            </Field>
            <Field id="af-slug" label="Slug" hint="Leave empty to generate from the name." error={err("slug")}>
              <input
                id="af-slug"
                className={cn(inputClass, "font-display text-[13px]")}
                value={values.slug}
                placeholder={slugify(values.name || "my-api")}
                onChange={(e) => set("slug", e.target.value)}
                {...aria("slug")}
              />
            </Field>
          </div>
          <Field id="af-tagline" label="Tagline" error={err("tagline")}>
            <input id="af-tagline" className={inputClass} value={values.tagline} onChange={(e) => set("tagline", e.target.value)} {...aria("tagline")} />
          </Field>
          <Field id="af-description" label="Description" hint="Shown on the API page. Defaults to the tagline." error={err("description")}>
            <textarea
              id="af-description"
              rows={4}
              className={cn(inputClass, "h-auto py-2 leading-relaxed")}
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
              {...aria("description")}
            />
          </Field>
        </section>

        {/* Classification */}
        <section className="grid grid-cols-2 gap-4">
          <Field id="af-category" label="Category" error={err("category")}>
            <select id="af-category" className={inputClass} value={values.category} onChange={(e) => set("category", e.target.value as ApiInput["category"])}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field id="af-protocol" label="Protocol">
            <select id="af-protocol" className={inputClass} value={values.protocol} onChange={(e) => set("protocol", e.target.value as ApiInput["protocol"])}>
              {PROTOCOLS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field id="af-auth" label="Auth type">
            <select id="af-auth" className={inputClass} value={values.authType} onChange={(e) => set("authType", e.target.value as ApiInput["authType"])}>
              {AUTH_TYPES.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </Field>
          <Field id="af-pricing" label="Pricing">
            <select id="af-pricing" className={inputClass} value={values.pricing} onChange={(e) => set("pricing", e.target.value as ApiInput["pricing"])}>
              {PRICING.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
        </section>

        {/* Languages */}
        <fieldset>
          <legend className="text-[13px] font-medium">Languages with an SDK</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {LANGUAGES.map((lang) => {
              const on = values.languages.includes(lang)
              return (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    set("languages", on ? values.languages.filter((l) => l !== lang) : [...values.languages, lang])
                  }
                  className={cn(
                    "h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    on
                      ? "border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {lang}
                </button>
              )
            })}
          </div>
        </fieldset>

        {/* Links */}
        <section className="space-y-4">
          <Field id="af-docsUrl" label="Docs URL" error={err("docsUrl")}>
            <input id="af-docsUrl" inputMode="url" className={inputClass} value={values.docsUrl} placeholder="https://" onChange={(e) => set("docsUrl", e.target.value)} {...aria("docsUrl")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="af-websiteUrl" label="Website URL" error={err("websiteUrl")}>
              <input id="af-websiteUrl" inputMode="url" className={inputClass} value={values.websiteUrl} placeholder="https://" onChange={(e) => set("websiteUrl", e.target.value)} {...aria("websiteUrl")} />
            </Field>
            <Field
              id="af-apiKeyUrl"
              label="Get API key URL"
              hint={values.authType === "None" ? "Not used: this API needs no credentials." : undefined}
              error={err("apiKeyUrl")}
            >
              <input
                id="af-apiKeyUrl"
                inputMode="url"
                className={inputClass}
                value={values.apiKeyUrl}
                placeholder="https://"
                disabled={values.authType === "None"}
                onChange={(e) => set("apiKeyUrl", e.target.value)}
                {...aria("apiKeyUrl")}
              />
            </Field>
          </div>
          <Field id="af-logoUrl" label="Logo URL" hint="https://… or a self-hosted /logos/<slug>.png" error={err("logoUrl")}>
            <input id="af-logoUrl" className={inputClass} value={values.logoUrl} placeholder="/logos/my-api.png" onChange={(e) => set("logoUrl", e.target.value)} {...aria("logoUrl")} />
          </Field>
        </section>

        {/* Placement */}
        <section className="divide-y divide-border rounded-xl border border-border">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <div>
              <p className="text-sm font-medium">Featured</p>
              <p className="text-xs text-muted-foreground">Editorial pick, shown first in the directory.</p>
            </div>
            <Switch checked={values.isFeatured} onChange={(v) => set("isFeatured", v)} label="Featured" />
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <div>
              <p className="text-sm font-medium">Sponsored</p>
              <p className="text-xs text-muted-foreground">Paid placement. Labelled &ldquo;Sponsored&rdquo; publicly.</p>
            </div>
            <Switch checked={values.isSponsored} onChange={(v) => set("isSponsored", v)} label="Sponsored" tone="amber" />
          </div>
        </section>
      </div>

      <div className="flex items-center justify-end gap-2 border-t bg-muted/30 px-5 py-3">
        <button type="button" onClick={onDone} className={buttonClass.ghost} disabled={pending}>
          Cancel
        </button>
        <button type="submit" className={buttonClass.primary} disabled={pending}>
          {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
          {pending ? copy.pending : copy.submit}
        </button>
      </div>
    </form>
  )
}
