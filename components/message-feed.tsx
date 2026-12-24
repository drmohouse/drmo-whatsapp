"use client";

import { memo } from "react";
import { AlertCircle, Check, CheckCheck, Reply } from "lucide-react";
import { clockTime, dayLabel, sameDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Message } from "@/lib/types";
import { MediaPreview, ReplyQuote, type LightboxItem } from "./message-media";

const GROUP_GAP_MS = 3 * 60 * 1000;

function Ticks({ status }: { status: string }) {
  if (status === "failed") return <AlertCircle className="size-3 text-danger" aria-label="Failed" />;
  if (status === "read") return <CheckCheck className="size-3.5 text-info" aria-label="Read" />;
  if (status === "delivered") return <CheckCheck className="size-3.5 opacity-60" aria-label="Delivered" />;
  return <Check className="size-3.5 opacity-60" aria-label="Sent" />;
}

type BubbleProps = {
  msg: Message;
  quoted?: Message;
  firstInGroup: boolean;
  highlight: string;
  active: boolean;
  onReply: (m: Message) => void;
  onJump: (id: string) => void;
  onZoom: (item: LightboxItem) => void;
};

const Bubble = memo(function Bubble({ msg, quoted, firstInGroup, highlight, active, onReply, onJump, onZoom }: BubbleProps) {
  const mine = msg.direction === "OUTBOUND";
  const failed = msg.status === "failed";
  const reply = (
    <button
      type="button"
      onClick={() => onReply(msg)}
      aria-label="Reply"
      title="Reply"
      className="mb-1 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity group-hover/row:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100 pointer-coarse:opacity-70"
    >
      <Reply className="size-3.5" />
    </button>
  );

  return (
    <div id={`msg-${msg.id}`} className={cn("group/row flex items-end gap-1 rounded-xl", mine ? "justify-end" : "justify-start", firstInGroup ? "mt-2" : "mt-0.5")}>
      {mine && reply}
      <div className={cn("flex min-w-0 max-w-[82%] flex-col sm:max-w-[72%] xl:max-w-[62%]", mine ? "items-end" : "items-start")}>
        <div
          className={cn(
            "w-fit max-w-full rounded-2xl px-3 py-1.5 text-sm",
            mine ? "bg-foreground text-background" : "bg-card text-foreground ring-1 ring-foreground/10",
            firstInGroup && (mine ? "rounded-br-md" : "rounded-bl-md"),
            failed && "ring-2 ring-danger",
          )}
        >
          {msg.replyToId && <ReplyQuote quoted={quoted} onDark={mine} onJump={onJump} />}
          <MediaPreview msg={msg} onZoom={onZoom} highlight={highlight} active={active} />
          {failed && msg.errorMessage && (
            <p className="mt-1 flex items-start gap-1 border-t border-background/20 pt-1 text-[11px] leading-snug" role="note">
              <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden />
              <span>Not delivered. {msg.errorMessage}</span>
            </p>
          )}
          <p className="mt-0.5 flex items-center justify-end gap-1 text-[10px] opacity-70">
            <time dateTime={msg.timestamp} title={new Date(msg.timestamp).toLocaleString()}>{clockTime(msg.timestamp)}</time>
            {mine && <Ticks status={msg.status} />}
          </p>
        </div>
      </div>
      {!mine && reply}
    </div>
  );
});

// Rendered newest first inside a flex-col-reverse container, which stays pinned to the latest
// message. A day's date chip follows its oldest message here, so it appears above it on screen.
type FeedProps = { messages: Message[]; activeId?: string } & Pick<BubbleProps, "highlight" | "onReply" | "onJump" | "onZoom">;

export function MessageFeed({ messages, activeId, ...shared }: FeedProps) {
  const byId = new Map(messages.map((m) => [m.id, m]));
  const newestFirst = [...messages].reverse();

  return newestFirst.flatMap((msg, i) => {
    const older = newestFirst[i + 1];
    const newDay = !older || !sameDay(older.timestamp, msg.timestamp);
    const firstInGroup =
      newDay || older.direction !== msg.direction || Date.parse(msg.timestamp) - Date.parse(older.timestamp) > GROUP_GAP_MS;
    const bubble = <Bubble key={msg.id} msg={msg} quoted={msg.replyToId ? byId.get(msg.replyToId) : undefined} firstInGroup={firstInGroup} active={msg.id === activeId} {...shared} />;
    if (!newDay) return [bubble];
    return [
      bubble,
      <div key={`day-${msg.id}`} className="my-3 flex justify-center">
        <span className="rounded-full bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm ring-1 ring-foreground/10">{dayLabel(msg.timestamp)}</span>
      </div>,
    ];
  });
}
