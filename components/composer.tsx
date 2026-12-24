"use client";

import { useEffect, useRef, useState } from "react";
import { CornerUpLeft, FileText, ImagePlus, Loader2, Lock, Send, Smile, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QUICK_REPLIES } from "@/lib/quick-replies";
import type { Message } from "@/lib/types";
import { EmojiPicker } from "./emoji-picker";

// Vercel rejects request bodies above 4.5 MB.
const MAX_BYTES = 4 * 1024 * 1024;

type Props = {
  phone: string;
  windowClosed: boolean;
  replyTo: Message | null;
  onClearReply: () => void;
  onSent: () => Promise<void>;
  onOpenTemplates: () => void;
};

export function Composer({ phone, windowClosed, replyTo, onClearReply, onSent, onOpenTemplates }: Props) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [repliesOpen, setRepliesOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Grow with the text up to ~6 lines, then scroll.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [text]);

  useEffect(() => {
    if (replyTo) inputRef.current?.focus();
  }, [replyTo]);

  const insertEmoji = (emoji: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + emoji + text.slice(end));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(start + emoji.length, start + emoji.length); });
  };

  const pickFile = (picked: File) => {
    if (picked.size > MAX_BYTES) return setError("File is larger than 4 MB.");
    setError("");
    setFile(picked);
  };

  async function send() {
    if (sending || windowClosed || (!text.trim() && !file)) return;
    setSending(true);
    setError("");
    try {
      let res: Response;
      if (file) {
        const form = new FormData();
        form.set("phone", phone);
        form.set("file", file);
        form.set("caption", text.trim());
        res = await fetch("/api/send-media", { method: "POST", body: form });
      } else {
        res = await fetch("/api/send", { method: "POST", body: JSON.stringify({ phone, text, replyToId: replyTo?.id }) });
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not send.");
      setText("");
      setFile(null);
      setEmojiOpen(false);
      onClearReply();
      await onSent();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="shrink-0 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]">
      {windowClosed && (
        <div role="status" className="mx-3 mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning-soft-foreground ring-1 ring-warning-border">
          <Lock className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-40 flex-1">The 24-hour reply window has closed. WhatsApp only allows an approved template now.</span>
          <Button size="xs" variant="outline" onClick={onOpenTemplates}><FileText /> Send a template</Button>
        </div>
      )}
      {error && <p role="alert" className="mx-3 mt-2 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger-soft-foreground">{error}</p>}
      {emojiOpen && !windowClosed && <EmojiPicker onPick={insertEmoji} onClose={() => setEmojiOpen(false)} />}

      {repliesOpen && !windowClosed && (
        <ul className="mx-3 mt-2 max-h-44 overflow-y-auto rounded-xl bg-popover shadow-lg ring-1 ring-foreground/10" aria-label="Quick replies">
          {QUICK_REPLIES.map((q) => (
            <li key={q.title}>
              <button type="button" onClick={() => { setText(q.body); setRepliesOpen(false); inputRef.current?.focus(); }} className="flex w-full items-start gap-3 px-3 py-2 text-start hover:bg-muted">
                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{q.title}</span>
                <span dir="auto" className="min-w-0 flex-1 text-xs">{q.body}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {replyTo && !windowClosed && (
        <div className="mx-3 mt-2 flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-muted px-3 py-1.5">
            <CornerUpLeft className="size-3.5 shrink-0" aria-hidden />
            <p dir="auto" className="truncate text-xs text-muted-foreground">{replyTo.body || replyTo.fileName || "Attachment"}</p>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Cancel reply" onClick={onClearReply}><X /></Button>
        </div>
      )}

      {file && (
        <div className="mx-3 mt-2 flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5">
          <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <p className="min-w-0 flex-1 truncate text-xs font-medium">{file.name}</p>
          <Button variant="ghost" size="icon-sm" aria-label="Remove attachment" onClick={() => setFile(null)}><X /></Button>
        </div>
      )}

      <div className="flex items-end gap-2 p-3">
        <input ref={fileRef} type="file" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pickFile(f); e.target.value = ""; }} />
        <Button variant="ghost" size="icon" aria-label="Attach a file" disabled={windowClosed} onClick={() => fileRef.current?.click()}><ImagePlus /></Button>
        <Button variant={emojiOpen ? "secondary" : "ghost"} size="icon" aria-label="Emoji" aria-pressed={emojiOpen} disabled={windowClosed} onClick={() => setEmojiOpen((v) => !v)}><Smile /></Button>
        <Button variant={repliesOpen ? "secondary" : "ghost"} size="icon" aria-label="Quick replies" disabled={windowClosed} onClick={() => setRepliesOpen((v) => !v)}><Zap /></Button>
        <Button variant="ghost" size="icon" aria-label="Send a template" onClick={onOpenTemplates}><FileText /></Button>
        <textarea
          ref={inputRef}
          dir="auto"
          rows={1}
          value={text}
          disabled={windowClosed}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            const touch = window.matchMedia("(pointer: coarse)").matches;
            if (e.key === "Enter" && !e.shiftKey && !touch && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.files[0];
            if (pasted) { e.preventDefault(); pickFile(pasted); }
          }}
          aria-label="Message"
          placeholder={windowClosed ? "Window closed" : file ? "Add a caption…" : "Message"}
          className="max-h-36 min-h-9 min-w-0 flex-1 resize-none rounded-lg border-0 bg-muted px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <Button size="icon" aria-label="Send message" disabled={windowClosed || sending || (!text.trim() && !file)} onClick={send}>
          {sending ? <Loader2 className="animate-spin" /> : <Send />}
        </Button>
      </div>
    </div>
  );
}
