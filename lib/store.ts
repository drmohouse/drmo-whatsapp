import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

export const chatIdFor = (phone: string) => `${phone}@c.us`;

/** Saves a message once. Returns false when it was already stored (Meta retries deliveries). */
export async function saveMessage(
  contact: { phone: string; name?: string },
  message: Omit<Prisma.MessageCreateManyInput, "chatId">,
): Promise<boolean> {
  const id = chatIdFor(contact.phone);
  const at = message.timestamp as Date;

  await prisma.chat.upsert({
    where: { id },
    update: contact.name ? { name: contact.name } : {},
    create: { id, phoneNumber: contact.phone, name: contact.name ?? contact.phone },
  });

  const { count } = await prisma.message.createMany({
    data: [{ ...message, chatId: id }],
    skipDuplicates: true,
  });
  if (count === 0) return false;

  if (message.direction === "INBOUND") {
    await prisma.chat.update({ where: { id }, data: { unreadCount: { increment: 1 } } });
  }
  // A late retry of an old message must not replace a newer preview.
  await prisma.chat.updateMany({
    where: { id, OR: [{ lastMessageAt: null }, { lastMessageAt: { lte: at } }] },
    data: { lastMessage: message.body, lastMessageAt: at },
  });
  return true;
}
