import { SESSION_WINDOW_MS, shortDuration } from "./format";
import type { Chat } from "./types";

/** Where a conversation stands: whether the customer is waiting, and how long free text stays allowed. */
export function chatState(chat: Chat, now = Date.now()) {
  const inbound = chat.lastInboundAt ? Date.parse(chat.lastInboundAt) : null;
  const outbound = chat.lastOutboundAt ? Date.parse(chat.lastOutboundAt) : 0;
  const msLeft = inbound ? inbound + SESSION_WINDOW_MS - now : 0;
  const needsReply = !!inbound && inbound > outbound;
  return {
    needsReply,
    windowOpen: msLeft > 0,
    closesIn: msLeft > 0 ? shortDuration(msLeft / 60_000) : null,
    closingSoon: msLeft > 0 && msLeft < 2 * 60 * 60 * 1000,
    waiting: needsReply ? shortDuration((now - inbound) / 60_000) : null,
  };
}
