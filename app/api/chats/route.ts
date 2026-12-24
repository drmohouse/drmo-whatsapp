import { guard } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  const chats = await prisma.chat.findMany({
    orderBy: { lastMessageAt: { sort: "desc", nulls: "last" } },
    take: 200,
  });
  return Response.json(chats);
}
