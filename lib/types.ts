export type Chat = {
  id: string;
  name: string;
  phoneNumber: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  optedOut: boolean;
  lastInboundAt: string | null;
  lastOutboundAt: string | null;
};

export type Message = {
  id: string;
  body: string;
  direction: "INBOUND" | "OUTBOUND";
  timestamp: string;
  mediaType: string | null;
  fileName: string | null;
  status: string;
  errorMessage: string | null;
  replyToId: string | null;
};
