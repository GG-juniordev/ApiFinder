"use client"

import { useState, useTransition, type ReactNode } from "react"
import Link from "next/link"
import { ArrowUpRight, Check, ChevronDown, Inbox, Loader2, Pencil, Sparkles, X } from "lucide-react"
import { toast } from "sonner"

import { ApiLogo } from "@/components/app/api-logo"
import { buttonClass, inputClass, RelativeTime, reviewToast, StatusBadge } from "@/components/admin/admin-ui"
import { ApiFormSheet } from "@/components/admin/api-form-sheet"
import { Modal } from "@/components/ui/modal"
import type { SubmissionStatus } from "@/lib/account/types"
import { approveSubmission, rejectSubmission } from "@/lib/admin/actions"
import { toApiInput, type AdminSubmission } from "@/lib/admin/schemas"
import { cn } from "@/lib/utils"

type Filter = SubmissionStatus | "all"
const FILTERS: { value: Filter; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
]

export function SubmissionsPanel({ submissions }: { submissions: AdminSubmission[] }) {
  const [filter, setFilter] = useState<Filter>("pending")
  const [editing, setEditing] = useState<AdminSubmission | null>(null)
  const [rejecting, setRejecting] = useState<AdminSubmission | null>(null)

  const counts = Object.fromEntries(
    FILTERS.map(({ value }) => [
      value,
      value === "all" ? submissions.length : submissions.filter((s) => s.status === value).length,
    ])
  ) as Record<Filter, number>
  const visible = filter === "all" ? submissions : submissions.filter((s) => s.status === filter)

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Filter submissions" className="flex flex-wrap gap-1.5">
        {FILTERS.map(({ value, label }) => {
          const active = filter === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setFilter(value)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                active
                  ? "border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                  : "border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
              <span className="text-[11px] tabular-nums opacity-70">{counts[value]}</span>
            </button>
          )
        })}
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed px-4 py-14 text-center">
          <Inbox aria-hidden="true" className="size-6 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium">
            {filter === "pending" ? "Inbox zero" : `No ${filter === "all" ? "" : filter} submissions`}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {filter === "pending" ? "New API submissions will show up here for review." : "Nothing to show for this filter."}
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {visible.map((s) => (
            <SubmissionRow key={s.id} submission={s} onEdit={() => setEditing(s)} onReject={() => setRejecting(s)} />
          ))}
        </ul>
      )}

      <ApiFormSheet
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        mode="approve"
        initial={toApiInput(editing ?? undefined)}
        onSubmit={(values) => approveSubmission(editing!.id, values)}
      />
      <RejectModal submission={rejecting} onClose={() => setRejecting(null)} />
    </div>
  )
}

function SubmissionRow({
  submission: s,
  onEdit,
  onReject,
}: {
  submission: AdminSubmission
  onEdit: () => void
  onReject: () => void
}) {
  const [open, setOpen] = useState(false)
  const [approving, startApprove] = useTransition()
  const canApprove = s.status !== "approved"

  function approve() {
    startApprove(async () => {
      const result = await approveSubmission(s.id)
      if (result.ok) reviewToast("approved", result.data)
      else toast.error(result.error, result.fields ? { action: { label: "Edit", onClick: onEdit } } : undefined)
    })
  }

  return (
    <li className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:p-4">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <ApiLogo name={s.name} logoUrl={s.logoUrl} className="size-10" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="truncate text-sm font-semibold">{s.name}</span>
              <StatusBadge status={s.status} />
              {s.priority && (
                <span className="inline-flex h-5 items-center rounded-md bg-sky-500/10 px-1.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-500/30 ring-inset dark:text-sky-300">
                  Priority
                </span>
              )}
              {s.wantsFeatured && (
                <span className="inline-flex h-5 items-center gap-1 rounded-md bg-amber-500/10 px-1.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-500/30 ring-inset dark:text-amber-300">
                  <Sparkles aria-hidden="true" className="size-3" />
                  Wants sponsored
                </span>
              )}
            </span>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
              {s.tagline ?? "No tagline"} · {s.submitterEmail ?? "unknown submitter"} ·{" "}
              <RelativeTime iso={s.createdAt} />
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
          />
        </button>

        {canApprove && (
          <div className="grid grid-cols-3 gap-2 sm:flex sm:shrink-0">
            <button type="button" onClick={approve} disabled={approving} className={buttonClass.primary}>
              {approving ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <Check aria-hidden="true" className="size-4" />}
              <span className="sm:hidden">Approve</span>
              <span className="hidden sm:inline">Approve &amp; publish</span>
            </button>
            <button type="button" onClick={onEdit} disabled={approving} className={buttonClass.secondary}>
              <Pencil aria-hidden="true" className="size-4" />
              Edit
            </button>
            {s.status === "pending" && (
              <button type="button" onClick={onReject} disabled={approving} className={buttonClass.ghost}>
                <X aria-hidden="true" className="size-4" />
                Reject
              </button>
            )}
          </div>
        )}
        {s.status === "approved" && s.publishedSlug && (
          <Link href={`/api/${s.publishedSlug}`} className={cn(buttonClass.ghost, "shrink-0")}>
            View listing
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        )}
      </div>

      {open && (
        <div className="border-t border-border bg-muted/20 px-4 py-4">
          {s.description && <p className="mb-4 max-w-prose text-sm leading-relaxed text-foreground/85">{s.description}</p>}
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Category">{s.category ?? "—"}</Detail>
            <Detail label="Protocol">{s.protocol ?? "—"}</Detail>
            <Detail label="Auth type">{s.authType ?? "—"}</Detail>
            <Detail label="Pricing">{s.pricing ?? "—"}</Detail>
            <Detail label="Sponsored / Featured">{s.wantsFeatured ? "Interested" : "No"}</Detail>
            <Detail label="Languages">{s.languages.length ? s.languages.join(", ") : "—"}</Detail>
            <Detail label="Docs URL">
              <ExternalUrl href={s.docsUrl} />
            </Detail>
            <Detail label="Website URL">{s.websiteUrl ? <ExternalUrl href={s.websiteUrl} /> : "—"}</Detail>
            <Detail label="API key URL">{s.apiKeyUrl ? <ExternalUrl href={s.apiKeyUrl} /> : "—"}</Detail>
            {s.reviewMessage && (
              <Detail label="Reason sent to submitter" long>
                {s.reviewMessage}
              </Detail>
            )}
            {s.reviewNote && (
              <Detail label="Internal note" long>
                {s.reviewNote}
              </Detail>
            )}
            {s.reviewedAt && (
              <Detail label="Reviewed">
                <RelativeTime iso={s.reviewedAt} />
              </Detail>
            )}
          </dl>
        </div>
      )}
    </li>
  )
}

function Detail({
  label,
  children,
  long = false,
}: {
  label: string
  children: ReactNode
  /** Free text: spans the full row and wraps instead of truncating. */
  long?: boolean
}) {
  return (
    <div className={cn("min-w-0", long && "sm:col-span-2 lg:col-span-3")}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5", long ? "whitespace-pre-line wrap-break-word" : "truncate")}>{children}</dd>
    </div>
  )
}

function ExternalUrl({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="inline-flex max-w-full items-center gap-1 rounded-sm font-display text-[13px] text-sky-700 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-sky-400"
    >
      <span className="truncate">{href.replace(/^https?:\/\//, "")}</span>
      <ArrowUpRight aria-hidden="true" className="size-3 shrink-0" />
    </a>
  )
}

function RejectModal({ submission, onClose }: { submission: AdminSubmission | null; onClose: () => void }) {
  const [message, setMessage] = useState("")
  const [note, setNote] = useState("")
  const [pending, startTransition] = useTransition()

  function reject() {
    if (!submission) return
    startTransition(async () => {
      const result = await rejectSubmission(submission.id, message, note)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      reviewToast("rejected", result.data)
      setMessage("")
      setNote("")
      onClose()
    })
  }

  return (
    <Modal
      open={submission !== null}
      onOpenChange={(open) => !open && onClose()}
      title={`Reject ${submission?.name ?? "submission"}?`}
      description="The submitter gets an email and an in-app notification with your reason. The internal note is for admins only."
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonClass.ghost} disabled={pending}>
            Cancel
          </button>
          <button type="button" onClick={reject} className={buttonClass.danger} disabled={pending}>
            {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            Reject submission
          </button>
        </>
      }
    >
      <label htmlFor="reject-message" className="text-[13px] font-medium">
        Reason for the submitter <span className="font-normal text-muted-foreground">(optional)</span>
      </label>
      <textarea
        id="reject-message"
        rows={3}
        maxLength={500}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="e.g. This API is already listed as Open Food Facts. Thanks for suggesting it!"
        className={cn(inputClass, "mt-1.5 h-auto py-2")}
      />
      <p className="mt-1.5 text-xs text-muted-foreground">
        Emailed to them and shown in their notifications. Leave empty to send a polite generic note.
      </p>

      <label htmlFor="reject-note" className="mt-4 block text-[13px] font-medium">
        Internal note <span className="font-normal text-muted-foreground">(optional, admins only)</span>
      </label>
      <textarea
        id="reject-note"
        rows={2}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="e.g. Duplicate of an existing listing"
        className={cn(inputClass, "mt-1.5 h-auto py-2")}
      />
    </Modal>
  )
}
