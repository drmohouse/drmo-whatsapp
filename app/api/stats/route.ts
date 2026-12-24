import { guard } from "@/lib/auth";
import { prisma } from "@/lib/db";

// The last 8 days, so the browser can bucket 7 full days in its own time zone.
export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  const messages = await prisma.message.findMany({
    where: { timestamp: { gte: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) } },
    orderBy: { timestamp: "desc" },
    take: 5000,
    select: { timestamp: true, direction: true, status: true },
  });
  return Response.json(messages);
}
