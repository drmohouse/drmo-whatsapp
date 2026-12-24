import { guard } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendToMeta } from "@/lib/meta";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard();
  if (denied) return denied;
  const { id } = await params;
  const messages = await prisma.message.findMany({
    where: { chatId: id },
    orderBy: { timestamp: "desc" },
    take: 200,
  });
  return Response.json(messages.reverse());
}

// Called when the operator opens a chat: clears the counter and shows blue ticks.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard();
  if (denied) return denied;
  const { id } = await params;
  const { count } = await prisma.chat.updateMany({
    where: { id, unreadCount: { gt: 0 } },
    data: { unreadCount: 0 },
  });
  if (count > 0) {
    const last = await prisma.message.findFirst({
      where: { chatId: id, direction: "INBOUND" },
      orderBy: { timestamp: "desc" },
      select: { id: true },
    });
    if (last) {
      await sendToMeta({ status: "read", message_id: last.id }).catch(() => {
        // Meta answers this with no message id, and a missed read receipt is harmless.
      });
    }
  }
  return Response.json({ success: true });
}
