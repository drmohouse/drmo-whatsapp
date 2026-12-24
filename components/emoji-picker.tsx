"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

const GROUPS: { id: string; icon: string; label: string; emojis: string }[] = [
  { id: "smileys", icon: "😀", label: "Smileys", emojis: "😀 😃 😄 😁 😆 😅 🤣 😂 🙂 😉 😊 😇 🥰 😍 🤩 😘 😋 😛 😜 🤪 🤗 🤔 🤨 😐 😑 😶 🙄 😏 😬 😌 😔 😪 😴 😷 🤒 🤕 🥳 😎 🤓 😕 😟 🙁 😮 😲 😳 🥺 😢 😭 😤 😠 😡" },
  { id: "gestures", icon: "👍", label: "Gestures", emojis: "👍 👎 👌 ✌️ 🤞 🤝 🙏 👏 🙌 👋 🤚 ✋ 💪 🫶 ☝️ 👆 👇 👉 👈 🤙 ✍️" },
  { id: "hearts", icon: "❤️", label: "Hearts and symbols", emojis: "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💕 💖 ✨ ⭐ 🌟 🔥 💯 ✅ ❌ ⚠️ ❗ ❓ 🎉 🎊 🎁" },
  { id: "things", icon: "📅", label: "Objects", emojis: "📅 🗓️ ⏰ 📍 📞 📱 💬 📝 📎 📄 📷 💳 💰 🧾 🏥 💊 🩺 🧴 💉 🦷 ✂️ 🚗 🏠 ☕ 🌸 🌞" },
]

// A small built-in picker, enough for support replies. Inserts at the cursor of the message box.
export function EmojiPicker({ onPick, onClose }: { onPick: (emoji: string) => void; onClose: () => void }) {
  const [group, setGroup] = useState(GROUPS[0].id)
  const current = GROUPS.find((g) => g.id === group) ?? GROUPS[0]
  return (
    <div className="mx-3 mt-2 overflow-hidden rounded-xl bg-popover shadow-lg ring-1 ring-foreground/10" role="dialog" aria-label="Emoji picker">
      <div className="flex items-center justify-between border-b border-border/60 px-2 py-1">
        <div className="flex gap-0.5" role="tablist" aria-label="Emoji groups">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={group === g.id}
              aria-label={g.label}
              title={g.label}
              onClick={() => setGroup(g.id)}
              className={cn("flex size-7 cursor-pointer items-center justify-center rounded-md text-base transition-colors", group === g.id ? "bg-muted" : "opacity-70 hover:bg-muted/60 hover:opacity-100")}
            >
              {g.icon}
            </button>
          ))}
        </div>
        <button type="button" aria-label="Close emoji picker" onClick={onClose} className="cursor-pointer text-muted-foreground hover:text-foreground"><X className="size-3.5" /></button>
      </div>
      <div className="grid max-h-40 grid-cols-8 gap-0.5 overflow-y-auto p-2 sm:grid-cols-12" role="listbox" aria-label={current.label}>
        {current.emojis.split(" ").map((e) => (
          <button key={e} type="button" role="option" aria-selected={false} aria-label={e} onClick={() => onPick(e)} className="flex size-8 cursor-pointer items-center justify-center rounded-md text-xl transition-transform hover:scale-110 hover:bg-muted">
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}
