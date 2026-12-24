"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { chatState } from "@/lib/chat-state";
import { initialsOf, tintFor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Chat } from "@/lib/types";
import { VolumeChart } from "./volume-chart";
import { usePoll } from "./use-poll";

export type StatMessage = { timestamp: string; direction: "INBOUND" | "OUTBOUND"; status: string };
const NONE: StatMessage[] = [];

function Tile({ label, value, hint }: { label: string; value: string | number; hint: string }) {
  return (
    <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function Overview({ chats, onSelect }: { chats: Chat[]; onSelect: (id: string) => void }) {
  const { data: messages, loaded } = usePoll("/api/stats", NONE, 30_000);

  const states = chats.map((chat) => ({ chat, ...chatState(chat) }));
  const waiting = states
    .filter((s) => s.needsReply)
    .sort((a, b) => Date.parse(a.chat.lastInboundAt!) - Date.parse(b.chat.lastInboundAt!));

  const sent = messages.filter((m) => m.direction === "OUTBOUND");
  const delivered = sent.filter((m) => m.status === "delivered" || m.status === "read").length;
  const read = sent.filter((m) => m.status === "read").length;
  const percent = (n: number) => (loaded && sent.length ? `${Math.round((n / sent.length) * 100)}%` : "–");

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="mx-auto max-w-4xl space-y-4">
        <h2 className="text-base font-medium">Overview</h2>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Tile label="Needs reply" value={waiting.length} hint={`of ${chats.length} conversations`} />
          <Tile label="Open windows" value={states.filter((s) => s.windowOpen).length} hint="free text allowed" />
          <Tile label="Delivered" value={percent(delivered)} hint={`${sent.length} sent in 8 days`} />
          <Tile label="Read" value={percent(read)} hint={`${sent.filter((m) => m.status === "failed").length} failed`} />
        </div>

        {loaded ? <VolumeChart messages={messages} /> : <div className="h-64 animate-pulse rounded-xl bg-card ring-1 ring-foreground/10" />}

        <section className="rounded-xl bg-card ring-1 ring-foreground/10">
          <h3 className="border-b border-border px-4 py-3 text-sm font-medium">Waiting for a reply</h3>
          {waiting.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-muted-foreground">Nobody is waiting.</p>
          ) : (
            <ul className="divide-y divide-border/50">
              {waiting.slice(0, 8).map((s) => (
                <li key={s.chat.id}>
                  <button type="button" onClick={() => onSelect(s.chat.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-start hover:bg-muted/50">
                    <Avatar className="size-8">
                      <AvatarFallback className={cn("text-xs", tintFor(s.chat.id))}>{initialsOf(s.chat.name)}</AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium"><bdi>{s.chat.name}</bdi></span>
                      <span className="block truncate text-xs text-muted-foreground"><bdi>{s.chat.lastMessage || "Attachment"}</bdi></span>
                    </span>
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", !s.windowOpen ? "bg-muted text-muted-foreground" : s.closingSoon ? "bg-danger-soft text-danger-soft-foreground" : "bg-warning-soft text-warning-soft-foreground")}>
                      {!s.windowOpen ? "Window closed" : s.closingSoon ? `Closes in ${s.closesIn}` : `Waiting ${s.waiting}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
