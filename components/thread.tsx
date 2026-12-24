"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Info, Loader2, Search } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { initialsOf, SESSION_WINDOW_MS, tintFor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Chat, Message } from "@/lib/types";
import { api } from "./api";
import { Composer } from "./composer";
import { ContactPanel } from "./contact-panel";
import { ThreadSearch } from "./thread-search";
import { MessageFeed } from "./message-feed";
import { Lightbox, type LightboxItem } from "./message-media";
import { TemplatePicker } from "./template-picker";
import { usePoll } from "./use-poll";

const NO_MESSAGES: Message[] = [];

// Scroll to a quoted message and flash it.
function jumpTo(id: string) {
  const el = document.getElementById(`msg-${id}`);
  el?.scrollIntoView({ block: "center", behavior: "smooth" });
  el?.animate([{ backgroundColor: "rgba(250, 204, 21, 0.35)" }, { backgroundColor: "transparent" }], { duration: 1600 });
}

export function Thread({ chat, onBack, onChange }: { chat: Chat; onBack: () => void; onChange: () => Promise<void> }) {
  const { data: messages, error, loaded, refresh } = usePoll(`/api/chats/${encodeURIComponent(chat.id)}`, NO_MESSAGES);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxItem | null>(null);

  const [infoOpen, setInfoOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null); // null while search is closed
  const [matchIndex, setMatchIndex] = useState(0);

  const needle = query?.trim().toLowerCase() ?? "";
  const matches = needle ? messages.filter((m) => m.body.toLowerCase().includes(needle)).reverse() : [];
  const activeId = matches[matchIndex]?.id;
  useEffect(() => {
    if (activeId) jumpTo(activeId);
  }, [activeId]);

  const lastInbound = messages.findLast((m) => m.direction === "INBOUND");
  const windowClosed = loaded && (!lastInbound || Date.now() - Date.parse(lastInbound.timestamp) > SESSION_WINDOW_MS);

  const clearReply = useCallback(() => setReplyTo(null), []);
  const closeLightbox = useCallback(() => setLightbox(null), []);
  const afterSend = useCallback(async () => {
    await refresh();
    await onChange();
  }, [refresh, onChange]);

  useEffect(() => {
    if (chat.unreadCount === 0) return;
    api(`/api/chats/${encodeURIComponent(chat.id)}`, { method: "POST" }).then(onChange, () => {});
  }, [chat.id, chat.unreadCount, onChange]);

  return (
    <>
      <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-2 py-1.5 sm:px-4">
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Back to conversations" onClick={onBack}><ArrowLeft /></Button>
        <Avatar className="size-9">
          <AvatarFallback className={cn("text-xs", tintFor(chat.id))}>{initialsOf(chat.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p dir="auto" className="truncate text-sm font-semibold leading-tight">{chat.name}</p>
          <p className="truncate text-xs leading-tight text-muted-foreground">+{chat.phoneNumber}</p>
        </div>
        <Button variant={query === null ? "ghost" : "secondary"} size="icon" aria-label="Search in conversation" onClick={() => { setQuery(query === null ? "" : null); setMatchIndex(0); }}><Search /></Button>
        <Button variant="ghost" size="icon" aria-label="Contact info" onClick={() => setInfoOpen(true)}><Info /></Button>
        {chat.optedOut && <span className="shrink-0 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning-soft-foreground">Asked to stop</span>}
      </header>

      {query !== null && (
        <ThreadSearch
          query={query}
          onQuery={(q) => { setQuery(q); setMatchIndex(0); }}
          index={matchIndex}
          total={matches.length}
          onStep={(by) => matches.length && setMatchIndex((i) => (i + by + matches.length) % matches.length)}
          onClose={() => setQuery(null)}
        />
      )}

      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto bg-muted/40 px-3 py-3 sm:px-5" aria-live="polite">
        {!loaded && !error ? (
          <Loader2 className="m-auto size-5 animate-spin text-muted-foreground" />
        ) : (
          <MessageFeed messages={messages} highlight={needle} activeId={activeId} onReply={setReplyTo} onJump={jumpTo} onZoom={setLightbox} />
        )}
        {error && <p role="alert" className="mx-auto rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger-soft-foreground">{error}</p>}
      </div>

      <Composer
        phone={chat.phoneNumber}
        windowClosed={windowClosed}
        replyTo={replyTo}
        onClearReply={clearReply}
        onSent={afterSend}
        onOpenTemplates={() => setTemplatesOpen(true)}
      />

      <TemplatePicker open={templatesOpen} phone={chat.phoneNumber} onClose={() => setTemplatesOpen(false)} onSent={afterSend} />
      <ContactPanel open={infoOpen} onClose={() => setInfoOpen(false)} chat={chat} messages={messages} />
      {lightbox && <Lightbox item={lightbox} onClose={closeLightbox} />}
    </>
  );
}
