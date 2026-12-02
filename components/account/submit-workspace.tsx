"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Circle,
  Loader2,
  MessageSquareText,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"

import { AnimatedTabs } from "@/components/account/animated-tabs"
import {
  Field,
  FormSection,
  Segmented,
  ToggleChip,
  inputClasses,
  primaryButton,
  secondaryButton,
} from "@/components/account/form"
import { relativeTime } from "@/components/account/plan-pill"
import { ApiLogo } from "@/components/app/api-logo"
import { ApiCardView } from "@/components/explore/api-card"
import { Modal } from "@/components/ui/modal"
import { useFocusFirstError } from "@/hooks/use-focus-first-error"
import {
  deleteSubmission,
  submitApi,
  updateSubmission,
} from "@/lib/account/actions"
import {
  fieldErrors,
  submissionSchema,
  type SubmissionField,
  type SubmissionInput,
} from "@/lib/account/schemas"
import type { Submission, SubmissionStatus } from "@/lib/account/types"
import {
  AUTH_TYPES,
  CATEGORIES,
  LANGUAGES,
  PRICING,
  PROTOCOLS,
  type Category,
  type Language,
} from "@/lib/apis/constants"
import { cn } from "@/lib/utils"

type Tab = "submit" | "mine"

type FormState = Omit<SubmissionInput, "category"> & { category: Category | "" }

const EMPTY_FORM: FormState = {
  name: "",
  tagline: "",
  description: "",
  websiteUrl: "",
  docsUrl: "",
  logoUrl: "",
  apiKeyUrl: "",
  category: "",
  protocol: "REST",
  authType: "API Key",
  pricing: "Freemium",
  languages: [],
  wantsFeatured: false,
}

const LANGUAGE_LABELS: Partial<Record<Language, string>> = {
  TypeScript: "JS / TS",
}

/** Pending and rejected submissions can be edited or deleted by their author. */
function isEditable(s: Submission) {
  return s.status === "pending" || s.status === "rejected"
}

/** A saved submission, back in the form's shape (for editing). */
function formFrom(s: Submission): FormState {
  return {
    name: s.name,
    tagline: s.tagline ?? "",
    description: s.description ?? "",
    websiteUrl: s.websiteUrl ?? "",
    docsUrl: s.docsUrl,
    logoUrl: s.logoUrl ?? "",
    apiKeyUrl: s.apiKeyUrl ?? "",
    category: s.category ?? "",
    protocol: s.protocol ?? EMPTY_FORM.protocol,
    authType: s.authType ?? EMPTY_FORM.authType,
    pricing: s.pricing ?? EMPTY_FORM.pricing,
    languages: s.languages,
    wantsFeatured: s.wantsFeatured,
  }
}

const STATUS: Record<SubmissionStatus, { label: string; className: string }> = {
  pending: {
    label: "Pending Review",
    className:
      "bg-amber-500/10 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  },
  approved: {
    label: "Approved",
    className:
      "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  },
  rejected: {
    label: "Rejected",
    className:
      "bg-zinc-500/10 text-zinc-600 ring-zinc-500/25 dark:text-zinc-300",
  },
}

function StatusPill({ status }: { status: SubmissionStatus }) {
  const s = STATUS[status]
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold ring-1 ring-inset",
        s.className
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {s.label}
    </span>
  )
}

/** A website's favicon, so the preview has a logo before one is pasted. */
function faviconFor(url: string) {
  try {
    const host = new URL(url).hostname
    return host.includes(".")
      ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`
      : null
  } catch {
    return null
  }
}

const HTTPS = /^https:\/\/[^\s/$.?#].[^\s]*$/i

export function SubmitWorkspace({
  initialSubmissions,
  initialTab,
}: {
  initialSubmissions: Submission[]
  initialTab: Tab
}) {
  const [tab, setTabState] = useState<Tab>(initialTab)
  const [submissions, setSubmissions] = useState(initialSubmissions)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [errors, setErrors] = useState<
    Partial<Record<SubmissionField, string>>
  >({})
  const [attempt, setAttempt] = useState(0)
  const [submitted, setSubmitted] = useState<Submission | null>(null)
  /** The submission being edited in the form (null = a new submission). */
  const [editing, setEditing] = useState<Submission | null>(null)
  const [toDelete, setToDelete] = useState<Submission | null>(null)
  const [deleting, startDelete] = useTransition()
  const [pending, startTransition] = useTransition()
  const formRef = useFocusFirstError(attempt)

  function startEdit(s: Submission) {
    setForm(formFrom(s))
    setErrors({})
    setSubmitted(null)
    setEditing(s)
    setTab("submit")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function cancelEdit() {
    setForm(EMPTY_FORM)
    setErrors({})
    setEditing(null)
    setTab("mine")
  }

  function confirmDelete() {
    const target = toDelete
    if (!target) return
    startDelete(async () => {
      const result = await deleteSubmission(target.id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setSubmissions((list) => list.filter((s) => s.id !== target.id))
      if (editing?.id === target.id) {
        setEditing(null)
        setForm(EMPTY_FORM)
      }
      setToDelete(null)
      toast.success(`${target.name} was deleted.`)
    })
  }

  function setTab(next: Tab) {
    setTabState(next)
    const url = new URL(window.location.href)
    if (next === "submit") url.searchParams.delete("tab")
    else url.searchParams.set("tab", next)
    window.history.replaceState(null, "", url)
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    const next = { ...form, [key]: value }
    setForm(next)
    // Re-check a field that is showing an error as soon as it's fixed.
    if (errors[key as SubmissionField]) {
      const result = submissionSchema.safeParse(next)
      const fresh = result.success
        ? {}
        : fieldErrors<SubmissionField>(result.error)
      setErrors((e) => ({ ...e, [key]: fresh[key as SubmissionField] }))
    }
  }

  function toggleLanguage(language: Language) {
    update(
      "languages",
      form.languages.includes(language)
        ? form.languages.filter((l) => l !== language)
        : [...form.languages, language]
    )
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    const parsed = submissionSchema.safeParse(form)
    if (!parsed.success) {
      setErrors(fieldErrors<SubmissionField>(parsed.error))
      setAttempt((n) => n + 1)
      toast.error("Check the highlighted fields.")
      return
    }
    startTransition(async () => {
      if (editing) {
        const wasRejected = editing.status === "rejected"
        const result = await updateSubmission(editing.id, parsed.data)
        if (!result.ok) {
          setErrors(result.fields ?? {})
          setAttempt((n) => n + 1)
          toast.error(result.error)
          return
        }
        // A resubmission goes back to the top (it was submitted "now").
        setSubmissions((list) =>
          wasRejected
            ? [result.data, ...list.filter((s) => s.id !== result.data.id)]
            : list.map((s) => (s.id === result.data.id ? result.data : s))
        )
        toast.success(
          wasRejected
            ? `${result.data.name} was resubmitted for review.`
            : `Changes to ${result.data.name} were saved.`
        )
        setEditing(null)
        setForm(EMPTY_FORM)
        setErrors({})
        setTab("mine")
        return
      }
      const result = await submitApi(parsed.data)
      if (!result.ok) {
        setErrors(result.fields ?? {})
        setAttempt((n) => n + 1)
        toast.error(result.error)
        return
      }
      setSubmissions((list) => [result.data, ...list])
      setSubmitted(result.data)
      setErrors({})
      toast.success(`${result.data.name} was submitted for review.`)
      window.scrollTo({ top: 0, behavior: "smooth" })
    })
  }

  function reset() {
    setForm(EMPTY_FORM)
    setErrors({})
    setSubmitted(null)
    setEditing(null)
  }

  // Live preview data.
  const previewLogo =
    (HTTPS.test(form.logoUrl ?? "") ? form.logoUrl : null) ||
    (HTTPS.test(form.websiteUrl ?? "") ? faviconFor(form.websiteUrl!) : null)
  const preview = {
    slug: "preview",
    name: form.name.trim(),
    tagline: form.tagline.trim(),
    logoUrl: previewLogo || null,
    category: form.category || null,
    protocol: form.protocol,
    languages: form.languages,
    pricing: form.pricing,
    isFeatured: false,
  }
  const checklist = [
    {
      label: "Name and tagline",
      done: !!form.name.trim() && !!form.tagline.trim(),
    },
    { label: "Description", done: form.description.trim().length >= 20 },
    { label: "Official docs URL", done: HTTPS.test(form.docsUrl) },
    { label: "Category", done: !!form.category },
    { label: "Logo", done: !!previewLogo },
    { label: "Languages", done: form.languages.length > 0 },
  ]
  const progress = checklist.filter((c) => c.done).length

  return (
    <div>
      <AnimatedTabs
        label="Submissions"
        value={tab}
        onChange={setTab}
        items={[
          {
            value: "submit",
            label: editing ? "Edit submission" : "Submit an API",
          },
          { value: "mine", label: "My submissions", count: submissions.length },
        ]}
        className="mb-8"
      />

      {tab === "mine" ? (
        <MySubmissions
          submissions={submissions}
          onNew={() => {
            reset()
            setTab("submit")
          }}
          onEdit={startEdit}
          onDelete={setToDelete}
        />
      ) : submitted ? (
        <div className="mx-auto max-w-lg rounded-2xl border bg-card px-6 py-12 text-center motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:fade-in">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/25 dark:text-emerald-400">
            <CheckCircle2 aria-hidden="true" className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">
            Thanks! {submitted.name} is in review
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Our team checks every submission before it goes live in the catalog.
            You can follow its status under My submissions.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <button type="button" onClick={reset} className={secondaryButton}>
              <Plus aria-hidden="true" className="size-4" />
              Submit another
            </button>
            <button
              type="button"
              onClick={() => setTab("mine")}
              className={primaryButton}
            >
              View my submissions
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-12">
          <form
            ref={formRef}
            onSubmit={onSubmit}
            noValidate
            className="min-w-0 space-y-6"
          >
            {editing && (
              <div
                className={cn(
                  "rounded-2xl border px-4 py-3.5",
                  editing.status === "rejected"
                    ? "border-amber-500/30 bg-amber-500/5"
                    : "border-sky-500/30 bg-sky-500/5"
                )}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <Pencil
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  <p className="min-w-0 flex-1 text-sm">
                    <span className="font-medium">Editing {editing.name}</span>{" "}
                    <span className="text-muted-foreground">
                      {editing.status === "rejected"
                        ? "· Saving sends it back to our team for review."
                        : "· Still pending, so your changes are reviewed together."}
                    </span>
                  </p>
                  <StatusPill status={editing.status} />
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="inline-flex h-8 items-center rounded-lg px-2.5 text-sm font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    Cancel
                  </button>
                </div>
                {editing.reviewMessage && (
                  <p className="mt-2.5 flex gap-2 border-t border-amber-500/20 pt-2.5 text-[13px] leading-relaxed whitespace-pre-line text-foreground/85">
                    <MessageSquareText
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                    <span>
                      <span className="font-medium text-foreground">
                        Reviewer:{" "}
                      </span>
                      {editing.reviewMessage}
                    </span>
                  </p>
                )}
              </div>
            )}
            <FormSection
              title="Basic info"
              description="How the API will be listed in the catalog."
            >
              <Field
                label="API name"
                error={errors.name}
                counter={{ value: form.name.length, max: 80 }}
              >
                {(a) => (
                  <input
                    {...a}
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    placeholder="e.g. Resend"
                    maxLength={100}
                    className={inputClasses}
                  />
                )}
              </Field>
              <Field
                label="Tagline"
                hint="One line, shown on the card."
                error={errors.tagline}
                counter={{ value: form.tagline.length, max: 120 }}
              >
                {(a) => (
                  <input
                    {...a}
                    value={form.tagline}
                    onChange={(e) => update("tagline", e.target.value)}
                    placeholder="e.g. Email API for developers"
                    maxLength={140}
                    className={inputClasses}
                  />
                )}
              </Field>
              <Field
                label="Description"
                hint="What it does, who it's for and what makes it stand out."
                error={errors.description}
                counter={{ value: form.description.length, max: 2000 }}
              >
                {(a) => (
                  <textarea
                    {...a}
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    rows={4}
                    maxLength={2200}
                    className={cn(
                      inputClasses,
                      "h-auto min-h-28 resize-y py-2 leading-relaxed"
                    )}
                  />
                )}
              </Field>
              <Field label="Category" error={errors.category}>
                {(a) => (
                  <select
                    {...a}
                    value={form.category}
                    onChange={(e) =>
                      update("category", e.target.value as Category | "")
                    }
                    className={cn(
                      inputClasses,
                      "appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9",
                      !form.category && "text-muted-foreground"
                    )}
                    style={{
                      backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2371717a' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                    }}
                  >
                    <option value="">Choose a category…</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            </FormSection>

            <FormSection
              title="Technical details"
              description="Helps developers filter and the AI recommend it."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Segmented
                  label="Protocol"
                  value={form.protocol}
                  onChange={(v) => update("protocol", v)}
                  options={PROTOCOLS.map((p) => ({ value: p, label: p }))}
                />
                <Segmented
                  label="Pricing"
                  value={form.pricing}
                  onChange={(v) => update("pricing", v)}
                  options={PRICING.map((p) => ({ value: p, label: p }))}
                />
              </div>
              <Segmented
                label="Auth type"
                value={form.authType}
                onChange={(v) => update("authType", v)}
                options={AUTH_TYPES.map((a) => ({ value: a, label: a }))}
              />
              <div>
                <p className="mb-1.5 text-sm font-medium">
                  Supported languages
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                    Official SDKs or first-class support
                  </span>
                </p>
                <div
                  role="group"
                  aria-label="Supported languages"
                  className="flex flex-wrap gap-1.5"
                >
                  {LANGUAGES.map((language) => (
                    <ToggleChip
                      key={language}
                      selected={form.languages.includes(language)}
                      onClick={() => toggleLanguage(language)}
                    >
                      {LANGUAGE_LABELS[language] ?? language}
                    </ToggleChip>
                  ))}
                </div>
              </div>
            </FormSection>

            <FormSection title="Links & media">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Official docs URL" error={errors.docsUrl}>
                  {(a) => (
                    <input
                      {...a}
                      type="url"
                      inputMode="url"
                      value={form.docsUrl}
                      onChange={(e) => update("docsUrl", e.target.value)}
                      placeholder="https://docs.example.com"
                      className={inputClasses}
                    />
                  )}
                </Field>
                <Field label="Website URL" optional error={errors.websiteUrl}>
                  {(a) => (
                    <input
                      {...a}
                      type="url"
                      inputMode="url"
                      value={form.websiteUrl}
                      onChange={(e) => update("websiteUrl", e.target.value)}
                      placeholder="https://example.com"
                      className={inputClasses}
                    />
                  )}
                </Field>
              </div>
              <Field
                label="API Key / Credentials Page URL"
                optional
                hint={
                  form.authType === "None"
                    ? "Not needed for APIs without authentication."
                    : "The page where developers create API keys, tokens or OAuth apps. Shown as a “Get API Key” button."
                }
                error={errors.apiKeyUrl}
              >
                {(a) => (
                  <input
                    {...a}
                    type="url"
                    inputMode="url"
                    value={form.apiKeyUrl}
                    onChange={(e) => update("apiKeyUrl", e.target.value)}
                    placeholder="https://dashboard.example.com/api-keys"
                    disabled={form.authType === "None"}
                    className={inputClasses}
                  />
                )}
              </Field>
              <Field
                label="Logo URL"
                optional
                hint="A square PNG or SVG works best. We use the website's icon until you add one."
                error={errors.logoUrl}
              >
                {(a) => (
                  <input
                    {...a}
                    type="url"
                    inputMode="url"
                    value={form.logoUrl}
                    onChange={(e) => update("logoUrl", e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className={inputClasses}
                  />
                )}
              </Field>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border bg-background p-4 transition-colors has-checked:border-sky-500/50 has-checked:bg-sky-500/5">
                <input
                  type="checkbox"
                  checked={form.wantsFeatured}
                  onChange={(e) => update("wantsFeatured", e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-sky-500"
                />
                <span>
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <Sparkles
                      aria-hidden="true"
                      className="size-3.5 text-sky-500"
                    />
                    Interested in Sponsored / Featured placement?
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    We&apos;ll reach out about featured spots on Explore. No
                    commitment.
                  </span>
                </span>
              </label>
            </FormSection>

            <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                Submissions are reviewed by our team before they appear in the
                catalog.
              </p>
              <button
                type="submit"
                disabled={pending}
                className={primaryButton}
              >
                {pending ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : editing?.status === "rejected" ? (
                  <RotateCcw aria-hidden="true" className="size-4" />
                ) : editing ? (
                  <Check aria-hidden="true" className="size-4" />
                ) : (
                  <Send aria-hidden="true" className="size-4" />
                )}
                {pending
                  ? editing
                    ? "Saving…"
                    : "Submitting…"
                  : editing?.status === "rejected"
                    ? "Resubmit for review"
                    : editing
                      ? "Save changes"
                      : "Submit for review"}
              </button>
            </div>
          </form>

          {/* Live preview */}
          <aside
            className="lg:sticky lg:top-24 lg:self-start"
            aria-label="Live preview"
          >
            <p className="mb-3 flex items-center justify-between font-display text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Live preview
              <span className="flex items-center gap-1.5 normal-case">
                <span className="size-1.5 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
                Updates as you type
              </span>
            </p>
            <div className="rounded-2xl border bg-muted/20 p-5">
              <ApiCardView api={preview} href={null} />
            </div>

            <div className="mt-4 rounded-2xl border bg-card p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">Listing quality</span>
                <span className="text-muted-foreground tabular-nums">
                  {progress} / {checklist.length}
                </span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-sky-500 transition-[width] duration-500"
                  style={{ width: `${(progress / checklist.length) * 100}%` }}
                />
              </div>
              <ul className="mt-3 space-y-1.5">
                {checklist.map((item) => (
                  <li
                    key={item.label}
                    className={cn(
                      "flex items-center gap-2 text-xs",
                      item.done ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {item.done ? (
                      <Check
                        aria-hidden="true"
                        className="size-3.5 text-sky-500"
                      />
                    ) : (
                      <Circle
                        aria-hidden="true"
                        className="size-3.5 opacity-40"
                      />
                    )}
                    {item.label}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}

      <Modal
        open={toDelete !== null}
        onOpenChange={(open) => !open && !deleting && setToDelete(null)}
        title={`Delete ${toDelete?.name ?? "this submission"}?`}
        description={
          toDelete?.status === "rejected"
            ? "It's removed from your submissions for good. You can always submit it again later."
            : "It's withdrawn from review and removed from your submissions for good."
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setToDelete(null)}
              disabled={deleting}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-destructive px-4 text-sm font-semibold text-white transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60"
            >
              {deleting ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Trash2 aria-hidden="true" className="size-4" />
              )}
              {deleting ? "Deleting…" : "Delete submission"}
            </button>
          </>
        }
      />
    </div>
  )
}

const rowAction =
  "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500"

function MySubmissions({
  submissions,
  onNew,
  onEdit,
  onDelete,
}: {
  submissions: Submission[]
  onNew: () => void
  onEdit: (submission: Submission) => void
  onDelete: (submission: Submission) => void
}) {
  if (submissions.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl border bg-card text-muted-foreground shadow-sm">
          <Send aria-hidden="true" className="size-5" />
        </span>
        <h2 className="mt-4 text-base font-semibold tracking-tight">
          No submissions yet
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Know a great API that&apos;s missing from the catalog? Submit it and
          track its review here.
        </p>
        <button
          type="button"
          onClick={onNew}
          className={cn(primaryButton, "mt-6")}
        >
          <Plus aria-hidden="true" className="size-4" />
          Submit an API
        </button>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="hidden grid-cols-[minmax(0,1fr)_140px_120px_140px] gap-4 border-b bg-muted/30 px-5 py-2.5 text-xs font-medium text-muted-foreground md:grid">
        <span>API</span>
        <span>Details</span>
        <span>Submitted</span>
        <span className="text-right">Status</span>
      </div>
      <ul className="divide-y">
        {submissions.map((s) => (
          <li
            key={s.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-4 md:grid-cols-[minmax(0,1fr)_140px_120px_140px]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <ApiLogo name={s.name} logoUrl={s.logoUrl} className="size-9" />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                  {s.name}
                  <a
                    href={s.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${s.name} docs`}
                    className="text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </a>
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {s.tagline ?? s.category ?? "Submitted from the AI Workspace"}
                </p>
              </div>
            </div>
            <p className="hidden truncate text-xs text-muted-foreground md:block">
              {[s.category, s.protocol, s.pricing]
                .filter(Boolean)
                .join(" · ") || "—"}
            </p>
            <p
              className="hidden text-xs text-muted-foreground tabular-nums md:block"
              suppressHydrationWarning
            >
              {relativeTime(s.createdAt)}
            </p>
            <div className="flex justify-end">
              <StatusPill status={s.status} />
            </div>
            {s.reviewMessage && (
              <div className="col-span-full flex gap-2.5 rounded-lg border border-border bg-muted/40 px-3 py-2.5 md:ml-12">
                <MessageSquareText
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                />
                <p className="min-w-0 text-[13px] leading-relaxed whitespace-pre-line text-foreground/85">
                  <span className="font-medium text-foreground">
                    Message from the reviewer:{" "}
                  </span>
                  {s.reviewMessage}
                </p>
              </div>
            )}
            {isEditable(s) && (
              <div className="col-span-full flex flex-wrap items-center justify-end gap-1 md:pl-12">
                {s.status === "rejected" && (
                  <span className="mr-auto text-xs text-muted-foreground">
                    Fix it up and resubmit, or remove it.
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onEdit(s)}
                  aria-label={`${s.status === "rejected" ? "Edit and resubmit" : "Edit"} ${s.name}`}
                  className={cn(
                    rowAction,
                    s.status === "rejected"
                      ? "bg-sky-500/10 text-sky-700 ring-1 ring-sky-500/25 ring-inset hover:bg-sky-500/15 dark:text-sky-300"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {s.status === "rejected" ? (
                    <RotateCcw aria-hidden="true" className="size-3.5" />
                  ) : (
                    <Pencil aria-hidden="true" className="size-3.5" />
                  )}
                  {s.status === "rejected" ? "Edit & resubmit" : "Edit"}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(s)}
                  aria-label={`Delete ${s.name}`}
                  className={cn(
                    rowAction,
                    "text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  )}
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  Delete
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="border-t bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
        Approved APIs appear in the{" "}
        <Link
          href="/explore"
          className="font-medium text-foreground hover:underline"
        >
          catalog
        </Link>{" "}
        once published.
      </p>
    </div>
  )
}
