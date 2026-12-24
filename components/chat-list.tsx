"use client";

import { memo, useState } from "react";
import { LayoutDashboard, LogOut, MessageSquare, Plus, Search, Settings, Wifi, WifiOff, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { chatState } from "@/lib/chat-state";
import { initialsOf, listTime, tintFor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Chat } from "@/lib/types";
import { api } from "./api";
import { disablePush } from "./push";
import { SettingsSheet } from "./settings-sheet";
import { ThemeToggle } from "./theme-toggle";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "reply", label: "Needs reply" },
] as const;

const Row = memo(function Row({ chat, active, onSelect }: { chat: Chat; active: boolean; onSelect: (id: string) => void }) {
  const unread = chat.unreadCount;
  const state = chatState(chat);
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(chat.id)}
        aria-current={active ? "true" : undefined}
        className={cn("relative flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-start transition-colors sm:px-4", active ? "bg-muted" : "hover:bg-muted/50")}
      >
        {active && <span className="absolute inset-y-2 inset-s-0 w-0.5 rounded-e-full bg-foreground" aria-hidden />}
        <Avatar className="size-11">
          <AvatarFallback className={cn("text-sm font-semibold", tintFor(chat.id))}>{initialsOf(chat.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p dir="auto" className={cn("truncate text-sm", unread ? "font-semibold" : "font-medium")}>{chat.name}</p>
            {chat.lastMessageAt && (
              <time dateTime={chat.lastMessageAt} className={cn("shrink-0 text-[11px] tabular-nums", unread ? "font-semibold text-foreground" : "text-muted-foreground")}>
                {listTime(chat.lastMessageAt)}
              </time>
            )}
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <p dir="auto" className={cn("truncate text-xs", unread ? "text-foreground/80" : "text-muted-foreground")}>{chat.lastMessage || "Attachment"}</p>
            {state.needsReply && state.windowOpen && (
              <span className={cn("ms-auto shrink-0 rounded-full px-1.5 text-[10px] font-medium", state.closingSoon ? "bg-danger-soft text-danger-soft-foreground" : "bg-warning-soft text-warning-soft-foreground")}>
                {state.closingSoon ? `Closes in ${state.closesIn}` : `Waiting ${state.waiting}`}
              </span>
            )}
            {unread > 0 && (
              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-foreground px-1.5 text-[10px] font-semibold text-background tabular-nums" aria-label={`${unread} unread`}>
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </div>
        </div>
      </button>
    </li>
  );
});

type Props = {
  chats: Chat[];
  pending: boolean;
  connected: boolean;
  activeChatId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onOverview: () => void;
};

async function logOut() {
  // A signed out device must stop receiving customer messages.
  await disablePush().catch(() => {});
  await api("/api/login", { method: "DELETE" });
  window.location.assign("/login");
}

export function ChatList({ chats, pending, connected, activeChatId, onSelect, onNewChat, onOverview }: Props) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [search, setSearch] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const needle = search.trim().toLowerCase();
  const shown = chats.filter(
    (c) =>
      (filter === "all" || (filter === "unread" ? c.unreadCount > 0 : chatState(c).needsReply)) &&
      (!needle || c.name.toLowerCase().includes(needle) || c.phoneNumber.includes(needle) || (c.lastMessage ?? "").toLowerCase().includes(needle)),
  );
  const counts = { all: chats.length, unread: chats.filter((c) => c.unreadCount > 0).length, reply: chats.filter((c) => chatState(c).needsReply).length };
  const totalUnread = chats.reduce((sum, c) => sum + c.unreadCount, 0);
  const filtered = filter !== "all" || !!needle;

  return (
    <div className="flex h-full min-h-0 flex-col bg-card">
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="text-sm font-semibold">WhatsApp</h1>
          {totalUnread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-[10px] font-semibold text-background tabular-nums">{totalUnread > 99 ? "99+" : totalUnread}</span>}
          <span role="status" className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", connected ? "bg-success-soft text-success-soft-foreground" : "bg-muted text-muted-foreground")}>
            {connected ? <Wifi className="size-3" aria-hidden /> : <WifiOff className="size-3" aria-hidden />}
            <span className="sr-only">{connected ? "Live" : "Offline"}</span>
          </span>
        </div>
        <div className="flex shrink-0 items-center">
          <Button variant="ghost" size="icon" aria-label="Overview" title="Overview" onClick={onOverview}><LayoutDashboard /></Button>
          <ThemeToggle />
          <Button variant="ghost" size="icon" aria-label="Settings" title="Settings" onClick={() => setSettingsOpen(true)}><Settings /></Button>
          <Button variant="ghost" size="icon" aria-label="New conversation" title="New conversation" onClick={onNewChat}><Plus /></Button>
          <Button variant="ghost" size="icon" aria-label="Log out" title="Log out" onClick={logOut}><LogOut /></Button>
        </div>
      </div>

      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <div className="shrink-0 space-y-2 border-b border-border px-3 py-2.5 sm:px-4">
        <div className="relative">
          <Search className="pointer-events-none absolute inset-s-2.5 top-2.5 size-3.5 text-muted-foreground" aria-hidden />
          <Input aria-label="Search conversations" placeholder="Search name, number or message…" value={search} onChange={(e) => setSearch(e.target.value)} className="ps-8 pe-8" />
          {search && (
            <button type="button" aria-label="Clear search" onClick={() => setSearch("")} className="absolute inset-e-2 top-2 flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground"><X className="size-3.5" /></button>
          )}
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Filter conversations">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn("h-7 cursor-pointer rounded-full px-2.5 text-xs font-medium ring-1 transition-colors", filter === f.id ? "bg-foreground text-background ring-foreground" : "bg-card text-muted-foreground ring-foreground/10 hover:text-foreground")}
            >
              {f.label}
              {counts[f.id] > 0 && <span className="ms-1 tabular-nums opacity-70">{counts[f.id]}</span>}
            </button>
          ))}
        </div>
      </div>

      {pending ? (
        <ul className="divide-y divide-border/40" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <li key={i} className="flex animate-pulse items-center gap-3 px-4 py-3">
              <span className="size-11 rounded-full bg-muted" />
              <span className="flex-1 space-y-2"><span className="block h-3 w-1/2 rounded bg-muted" /><span className="block h-3 w-3/4 rounded bg-muted" /></span>
            </li>
          ))}
        </ul>
      ) : shown.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted"><MessageSquare className="size-5 text-muted-foreground" aria-hidden /></span>
          <p className="text-sm font-medium">{filtered ? "No conversations match" : "No conversations yet"}</p>
          <p className="mt-1 text-xs text-muted-foreground">{filtered ? "Try another filter or search." : "Messages from customers appear here."}</p>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 divide-y divide-border/40 overflow-y-auto">
          {shown.map((c) => <Row key={c.id} chat={c} active={c.id === activeChatId} onSelect={onSelect} />)}
        </ul>
      )}
    </div>
  );
}
