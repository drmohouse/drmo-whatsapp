"use client"

import { Fragment, memo, useState } from "react"
import { cn } from "@/lib/utils"

const URL_RE = /((?:https?:\/\/|www\.)[^\s<]+[^\s<.,;:!?)\]}'"])/gi
const COLLAPSE_AT = 700
const COLLAPSED_LEN = 560

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

// One to four emoji and nothing else: shown large, like WhatsApp does.
function isEmojiOnly(text: string) {
  const t = text.trim()
  if (!t || t.length > 24) return false
  if (!/^[\p{Extended_Pictographic}‍️\u{1F3FB}-\u{1F3FF}\s]+$/u.test(t)) return false
  return [...t].filter((c) => /\p{Extended_Pictographic}/u.test(c)).length <= 4
}

function Highlighted({ text, query, active }: { text: string; query: string; active: boolean }) {
  if (!query) return <>{text}</>
  const parts = text.split(new RegExp(`(${escapeRe(query)})`, "gi"))
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === query.toLowerCase() ? (
          <mark key={i} className={cn("rounded px-0.5 text-inherit", active ? "bg-warning text-[#111110] ring-1 ring-warning-border" : "bg-warning/50")}>{p}</mark>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  )
}

// Message text with clickable links, per-message text direction, search highlighting, big emoji, and a
// "read more" fold for very long messages. Links only ever open http(s) addresses in a new tab.
export const MessageText = memo(function MessageText({
  text, highlight = "", active = false, className,
}: {
  text: string
  highlight?: string
  active?: boolean
  className?: string
}) {
  const [expanded, setExpanded] = useState(false)
  const query = highlight.trim()

  if (isEmojiOnly(text) && !query) return <p className={cn("text-3xl leading-tight", className)}>{text}</p>

  const long = text.length > COLLAPSE_AT && !expanded && !query
  const shown = long ? text.slice(0, COLLAPSED_LEN) : text
  const parts = shown.split(URL_RE)

  return (
    <div className={className}>
      <p dir="auto" className="whitespace-pre-wrap break-words leading-relaxed">
        {parts.map((part, i) => {
          // split() with a capture group puts the matched URLs at odd positions
          if (i % 2 === 1) {
            const href = /^https?:\/\//i.test(part) ? part : `https://${part}`
            return (
              <a key={i} href={href} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline underline-offset-2 hover:opacity-80">
                <Highlighted text={part} query={query} active={active} />
              </a>
            )
          }
          return <Highlighted key={i} text={part} query={query} active={active} />
        })}
        {long && "…"}
      </p>
      {long && (
        <button type="button" onClick={() => setExpanded(true)} className="mt-1 cursor-pointer text-xs font-medium underline underline-offset-2 opacity-80 hover:opacity-100">
          Read more
        </button>
      )}
    </div>
  )
})
