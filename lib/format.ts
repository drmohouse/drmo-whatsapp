export function initialsOf(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  // Phone-number-only names ("+2010…") read better as a hash than as "+".
  if (/^[+\d]/.test(parts[0])) return "#"
  return parts.slice(0, 2).map((w) => w[0]).join("").toUpperCase()
}

// Stable pastel per contact, so a conversation keeps its colour in the list, header and panel.
const TINTS = [
  "bg-info-soft text-info-soft-foreground",
  "bg-success-soft text-success-soft-foreground",
  "bg-warning-soft text-warning-soft-foreground",
  "bg-danger-soft text-danger-soft-foreground",
  "bg-neutral-soft text-neutral-soft-foreground",
]
export function tintFor(key: string): string {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0
  return TINTS[h % TINTS.length]
}

// Compact list timestamp: time today, "Yesterday", weekday this week, otherwise a date.
export function listTime(iso: string): string {
  const d = new Date(iso)
  const days = Math.floor((startOfDay(new Date()) - startOfDay(d)) / 86_400_000)
  if (days <= 0) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  if (days === 1) return "Yesterday"
  if (days < 7) return d.toLocaleDateString([], { weekday: "short" })
  return d.toLocaleDateString([], { month: "short", day: "numeric" })
}

export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

export function dayLabel(iso: string): string {
  const d = new Date(iso)
  const days = Math.floor((startOfDay(new Date()) - startOfDay(d)) / 86_400_000)
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days < 7) return d.toLocaleDateString([], { weekday: "long" })
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" })
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

export const sameDay = (a: string, b: string) => startOfDay(new Date(a)) === startOfDay(new Date(b))

// WhatsApp only lets us send free-form text within 24h of the customer's last message.
export const SESSION_WINDOW_MS = 24 * 60 * 60 * 1000

// What Meta's most common delivery failures mean, in plain words.
const DELIVERY_HINT: Record<string, string> = {
  "131047": "Sent outside the 24 hour window without a template.",
  "131026": "This number is not on WhatsApp, or cannot receive the message.",
  "131049": "Meta chose not to deliver it (the person rarely engages with business messages).",
  "131050": "The person opted out of this kind of message.",
  "131056": "Too many messages to this person too quickly.",
  "130429": "Sending rate limit reached. Try again shortly.",
  "132000": "The template variables do not match the template.",
  "132001": "The template does not exist in that language.",
  "132015": "The template is paused for low quality.",
  "132016": "The template is disabled.",
}

export function deliveryFailure(code?: string | null, message?: string | null): string {
  return (code && DELIVERY_HINT[code]) || message || "Meta did not say why."
}


// Minutes are shown as 45m, 3h or 2d.
export function shortDuration(mins: number): string {
  const m = Math.max(0, Math.round(mins));
  if (m < 60) return `${m}m`;
  if (m < 60 * 24) return `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`;
  return `${Math.floor(m / 1440)}d`;
}
