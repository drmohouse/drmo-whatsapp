import { guard } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  const chats = await prisma.chat.findMany({
    orderBy: { lastMessageAt: { sort: "desc", nulls: "last" } },
    take: 200,
  });
  const latest = await prisma.message.groupBy({
    by: ["chatId", "direction"],
    // A reply that never arrived does not count as answering the customer.
    where: { chatId: { in: chats.map((c) => c.id) }, status: { not: "failed" } },
    _max: { timestamp: true },
  });
  const at = (chatId: string, direction: "INBOUND" | "OUTBOUND") =>
    latest.find((l) => l.chatId === chatId && l.direction === direction)?._max.timestamp ?? null;

  return Response.json(
    chats.map((c) => ({ ...c, lastInboundAt: at(c.id, "INBOUND"), lastOutboundAt: at(c.id, "OUTBOUND") })),
  );
}
