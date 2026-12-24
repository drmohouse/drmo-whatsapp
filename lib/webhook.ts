import { prisma } from "./db";
import { notifyAll } from "./push";
import { chatIdFor, saveMessage } from "./store";

type Media = { id: string; mime_type: string; filename?: string; caption?: string };

type InboundMessage = {
  id: string;
  from: string;
  timestamp: string;
  type: string;
  context?: { id?: string };
  text?: { body: string };
  image?: Media;
  video?: Media;
  audio?: Media;
  document?: Media;
  sticker?: Media;
  button?: { text: string };
  interactive?: { button_reply?: { title: string }; list_reply?: { title: string } };
  location?: { latitude: number; longitude: number; name?: string };
  reaction?: { emoji?: string };
};

type Status = {
  id: string;
  status: string;
  errors?: { title?: string; message?: string; error_data?: { details?: string } }[];
};

export type WebhookPayload = {
  entry?: {
    changes?: {
      field: string;
      value: {
        messages?: InboundMessage[];
        contacts?: { wa_id: string; profile: { name: string } }[];
        statuses?: Status[];
      };
    }[];
  }[];
};

const STOP = ["stop", "unsubscribe", "stop all", "ايقاف", "إيقاف", "توقف", "الغاء الاشتراك", "إلغاء الاشتراك", "ايقاف الرسائل", "إيقاف الرسائل"];
const START = ["start", "subscribe", "استئناف", "اشتراك"];

// Which earlier states each status may replace. Meta can deliver these out of order.
const REPLACES: Record<string, string[]> = {
  delivered: ["sent"],
  read: ["sent", "delivered"],
  failed: ["sent"],
};

function bodyOf(msg: InboundMessage): string {
  const media = msg.image ?? msg.video ?? msg.document;
  if (msg.text) return msg.text.body;
  if (media) return media.caption ?? media.filename ?? "";
  if (msg.button) return msg.button.text;
  if (msg.interactive) {
    return msg.interactive.button_reply?.title ?? msg.interactive.list_reply?.title ?? "";
  }
  if (msg.location) {
    const { latitude, longitude, name } = msg.location;
    return `📍 ${name ?? ""} https://maps.google.com/?q=${latitude},${longitude}`;
  }
  if (msg.reaction) return `Reacted ${msg.reaction.emoji ?? "(removed)"}`;
  if (msg.audio || msg.sticker) return "";
  return `[${msg.type} message]`;
}

async function handleMessage(msg: InboundMessage, name?: string) {
  const media = msg.image ?? msg.video ?? msg.audio ?? msg.document ?? msg.sticker;
  const body = bodyOf(msg);

  const isNew = await saveMessage(
    { phone: msg.from, name },
    {
      id: msg.id,
      body,
      direction: "INBOUND",
      timestamp: new Date(Number(msg.timestamp) * 1000),
      mediaType: media ? msg.type : null,
      mediaFileId: media?.id ?? null,
      mediaMimeType: media?.mime_type ?? null,
      fileName: media?.filename ?? null,
      replyToId: msg.context?.id ?? null,
    },
  );

  // Meta retries deliveries, so only the first one raises an alert. A failed alert must not fail
  // the webhook.
  if (isNew && !msg.reaction) {
    await notifyAll({
      title: name ?? `+${msg.from}`,
      body: body.slice(0, 140) || "Sent an attachment",
      chatId: chatIdFor(msg.from),
    }).catch((err) => console.error("Push failed", err));
  }

  const keyword = body.trim().toLowerCase().replace(/[.!؟?]+$/g, "");
  if (msg.type === "text" && (STOP.includes(keyword) || START.includes(keyword))) {
    await prisma.chat.update({
      where: { id: chatIdFor(msg.from) },
      data: { optedOut: STOP.includes(keyword) },
    });
  }
}

async function handleStatus(status: Status) {
  const replaces = REPLACES[status.status];
  if (!replaces) return;
  const error = status.errors?.[0];
  await prisma.message.updateMany({
    where: { id: status.id, status: { in: replaces } },
    data: {
      status: status.status,
      errorMessage: error?.error_data?.details ?? error?.message ?? error?.title ?? null,
    },
  });
}

export async function handleWebhook(payload: WebhookPayload) {
  for (const change of (payload.entry ?? []).flatMap((e) => e.changes ?? [])) {
    if (change.field !== "messages") continue;
    const { messages = [], contacts = [], statuses = [] } = change.value;
    for (const status of statuses) await handleStatus(status);
    for (const msg of messages) {
      await handleMessage(msg, contacts.find((c) => c.wa_id === msg.from)?.profile.name);
    }
  }
}
