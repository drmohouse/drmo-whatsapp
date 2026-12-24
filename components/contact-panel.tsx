"use client";

import { Copy, FileText, Image as ImageIcon, Mic, Video } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { chatState } from "@/lib/chat-state";
import { initialsOf, tintFor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Chat, Message } from "@/lib/types";

const ICONS: Record<string, typeof FileText> = { image: ImageIcon, sticker: ImageIcon, video: Video, audio: Mic };

export function ContactPanel({ open, onClose, chat, messages }: { open: boolean; onClose: () => void; chat: Chat; messages: Message[] }) {
  const state = chatState(chat);
  const files = messages.filter((m) => m.mediaType).reverse();
  const rows = [
    ["Reply window", state.windowOpen ? `Open, ${state.closesIn} left` : "Closed"],
    ["Messages received", messages.filter((m) => m.direction === "INBOUND").length],
    ["Messages sent", messages.filter((m) => m.direction === "OUTBOUND").length],
    ["First message here", messages[0] ? new Date(messages[0].timestamp).toLocaleDateString([], { dateStyle: "medium" }) : "–"],
    ["Automated messages", chat.optedOut ? "Asked to stop" : "Allowed"],
  ];

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-sm">
        <SheetHeader className="items-center border-b border-border p-6 text-center">
          <Avatar className="size-16"><AvatarFallback className={cn("text-lg font-semibold", tintFor(chat.id))}>{initialsOf(chat.name)}</AvatarFallback></Avatar>
          <SheetTitle>{chat.name}</SheetTitle>
          <SheetDescription dir="ltr">+{chat.phoneNumber}</SheetDescription>
          <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(`+${chat.phoneNumber}`)}><Copy /> Copy number</Button>
        </SheetHeader>
        <dl className="divide-y divide-border/50 px-5">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 py-2.5 text-sm">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-end font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="space-y-2 border-t border-border p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Shared files</p>
          {files.length === 0 && <p className="text-xs text-muted-foreground">Nothing shared yet.</p>}
          {files.map((m) => {
            const Icon = ICONS[m.mediaType!] ?? FileText;
            return (
              <a key={m.id} href={`/api/media/${encodeURIComponent(m.id)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted">
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-sm">{m.fileName ?? m.mediaType}</span>
                <span className="text-[11px] text-muted-foreground">{new Date(m.timestamp).toLocaleDateString([], { month: "short", day: "numeric" })}</span>
              </a>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
