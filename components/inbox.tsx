"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Chat } from "@/lib/types";
import { ChatList } from "./chat-list";
import { NewChatSheet } from "./new-chat-sheet";
import { Overview } from "./overview";
import { Thread } from "./thread";
import { usePoll } from "./use-poll";

const NO_CHATS: Chat[] = [];

export function Inbox() {
  const { data: chats, error, loaded, refresh } = usePoll("/api/chats", NO_CHATS);
  const [selected, setSelected] = useState<string | null>(null);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false); // phones only; wide screens show it by default
  const chat = chats.find((c) => c.id === selected);
  // Opens the chat behind a tapped alert, whether the app was closed or already running.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("chat");
    if (fromUrl) {
      setSelected(fromUrl);
      window.history.replaceState(null, "", "/");
    }
    const onMessage = (e: MessageEvent) => e.data?.chatId && setSelected(e.data.chatId);
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => navigator.serviceWorker?.removeEventListener("message", onMessage);
  }, []);
  const unread = chats.reduce((sum, c) => sum + c.unreadCount, 0);
  useEffect(() => {
    document.title = unread ? `(${unread}) DRMO WhatsApp` : "DRMO WhatsApp";
  }, [unread]);

  return (
    <div className="flex h-dvh min-h-0">
      <aside aria-label="Conversations" className={cn("min-h-0 shrink-0 border-e border-border lg:w-90", chat || overviewOpen ? "hidden lg:block" : "w-full")}>
        <ChatList
          chats={chats}
          pending={!loaded && !error}
          connected={loaded && !error}
          activeChatId={selected}
          onSelect={setSelected}
          onNewChat={() => setNewChatOpen(true)}
          onOverview={() => { setSelected(null); setOverviewOpen(true); }}
        />
      </aside>

      <main className={cn("min-w-0 flex-1 flex-col", chat || overviewOpen ? "flex" : "hidden lg:flex")}>
        {chat ? (
          <Thread key={chat.id} chat={chat} onBack={() => setSelected(null)} onChange={refresh} />
        ) : (
          <>
            <Button variant="ghost" size="sm" className="m-2 self-start lg:hidden" onClick={() => setOverviewOpen(false)}><ArrowLeft /> Chats</Button>
            <Overview chats={chats} onSelect={setSelected} />
          </>
        )}
      </main>

      <NewChatSheet
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        onStarted={async (phone) => {
          await refresh();
          setSelected(`${phone}@c.us`);
        }}
      />
    </div>
  );
}
