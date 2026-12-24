import { prisma } from "./db";
import { sendToMeta } from "./meta";

export const RECEIPT_MODES = ["ALWAYS", "ON_REPLY", "NEVER"] as const;
export type ReceiptMode = (typeof RECEIPT_MODES)[number];

export async function getReceiptMode(): Promise<ReceiptMode> {
  const row = await prisma.setting.findUnique({ where: { key: "receiptMode" } });
  return RECEIPT_MODES.find((m) => m === row?.value) ?? "ALWAYS";
}

/** Shows blue ticks on the customer's latest message, which also covers the ones before it. */
export async function sendReadReceipt(chatId: string) {
  const last = await prisma.message.findFirst({
    where: { chatId, direction: "INBOUND" },
    orderBy: { timestamp: "desc" },
    select: { id: true },
  });
  if (!last) return;
  await sendToMeta({ status: "read", message_id: last.id }).catch(() => {
    // Meta answers this with no message id, and a missed read receipt is harmless.
  });
}

export async function afterReply(chatId: string) {
  // The reply has already gone out. A failure here must not be reported as a failed send.
  try {
    if ((await getReceiptMode()) === "ON_REPLY") await sendReadReceipt(chatId);
  } catch (err) {
    console.error("Read receipt not sent", err);
  }
}
