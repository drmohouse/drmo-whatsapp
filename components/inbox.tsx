"use client";

import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Chat } from "@/lib/types";
import { ChatList } from "./chat-list";
import { NewChatSheet } from "./new-chat-sheet";
import { Thread } from "./thread";
import { usePoll } from "./use-poll";

const NO_CHATS: Chat[] = [];

export function Inbox() {
  const { data: chats, error, loaded, refresh } = usePoll("/api/chats", NO_CHATS);
  const [selected, setSelected] = useState<string | null>(null);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const chat = chats.find((c) => c.id === selected);

  return (
    <div className="flex h-dvh min-h-0">
      <aside aria-label="Conversations" className={cn("min-h-0 shrink-0 border-e border-border lg:w-90", chat ? "hidden lg:block" : "w-full")}>
        <ChatList
          chats={chats}
          pending={!loaded && !error}
          connected={loaded && !error}
          activeChatId={selected}
          onSelect={setSelected}
          onNewChat={() => setNewChatOpen(true)}
        />
      </aside>

      <main className={cn("min-w-0 flex-1 flex-col", chat ? "flex" : "hidden lg:flex")}>
        {chat ? (
          <Thread key={chat.id} chat={chat} onBack={() => setSelected(null)} onChange={refresh} />
        ) : (
          <div className="m-auto flex flex-col items-center px-6 text-center">
            <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-card ring-1 ring-foreground/10">
              <MessageSquare className="size-5 text-muted-foreground" aria-hidden />
            </span>
            <p className="text-sm font-medium">Select a conversation</p>
            <p className="mt-1 text-xs text-muted-foreground">Or start a new one with a template.</p>
          </div>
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
