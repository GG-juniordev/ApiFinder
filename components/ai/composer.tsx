"use client"

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { ArrowUp, Square } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Message box: Enter sends, Shift+Enter adds a line. The toolbar under the
 * text holds the context selectors; while a response streams, Send becomes
 * Stop.
 */
export function Composer({
  onSend,
  onStop,
  busy,
  disabled,
  placeholder = "Describe your project or ask about an API…",
  autoFocus,
  initialText,
  toolbar,
  className,
}: {
  /** Return false to keep the text in the box (e.g. sending waits on a question). */
  onSend: (text: string) => boolean | void
  onStop: () => void
  busy: boolean
  disabled?: boolean
  placeholder?: string
  autoFocus?: boolean
  /** Pre-filled text (e.g. from a "Compare with AI" link). */
  initialText?: string
  /** Left side of the toolbar (context selectors). */
  toolbar?: ReactNode
  className?: string
}) {
  const [text, setText] = useState(initialText ?? "")
  const ref = useRef<HTMLTextAreaElement>(null)
  const canSend = !!text.trim() && !busy && !disabled

  // Autofocus only with a precise pointer (mouse/trackpad). On phones it
  // would pop the keyboard and scroll the page under the header on load.
  useEffect(() => {
    if (!autoFocus || disabled) return
    if (!window.matchMedia("(pointer: fine)").matches) return
    const el = ref.current
    if (!el) return
    el.focus({ preventScroll: true })
    // With pre-filled text, put the caret at the end, ready to edit or send.
    el.setSelectionRange(el.value.length, el.value.length)
  }, [autoFocus, disabled])

  function submit(event?: FormEvent) {
    event?.preventDefault()
    if (!canSend) return
    if (onSend(text.trim()) === false) return
    setText("")
    ref.current?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form
      onSubmit={submit}
      onClick={(e) => {
        // Clicking the padding focuses the textarea, like one big input.
        if (e.target === e.currentTarget) ref.current?.focus()
      }}
      className={cn(
        "rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_40px_-18px_rgb(0_0_0/0.35)] transition-[border-color,box-shadow] focus-within:border-sky-500/50 focus-within:ring-4 focus-within:ring-sky-500/10",
        className
      )}
    >
      <label htmlFor="ai-composer" className="sr-only">
        Message
      </label>
      <textarea
        id="ai-composer"
        ref={ref}
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        rows={1}
        maxLength={12000}
        className="block field-sizing-content max-h-52 min-h-[3.25rem] w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
      />
      <div className="flex items-center gap-2 px-2 pb-2">
        <div className="min-w-0 flex-1">{toolbar}</div>
        <span className="hidden text-[11px] text-muted-foreground select-none md:inline">
          <kbd className="font-display">↵</kbd> send ·{" "}
          <kbd className="font-display">⇧↵</kbd> new line
        </span>
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground text-background transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Square aria-hidden="true" className="size-3 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            aria-label="Send message"
            disabled={!canSend}
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
              canSend
                ? "bg-sky-500 text-zinc-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] hover:bg-sky-400"
                : "cursor-not-allowed bg-muted text-muted-foreground"
            )}
          >
            <ArrowUp aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
    </form>
  )
}
