import { guard } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { vapidKeys } from "@/lib/push";

const bad = () => Response.json({ error: "Invalid subscription." }, { status: 400 });

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return Response.json({ publicKey: (await vapidKeys()).publicKey });
}

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const input = await req.json().catch(() => null);
  const endpoint = input?.endpoint;
  const { p256dh, auth } = input?.keys ?? {};
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || typeof p256dh !== "string" || typeof auth !== "string") {
    return bad();
  }
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { p256dh, auth },
    create: { endpoint, p256dh, auth },
  });
  return Response.json({ success: true });
}

export async function DELETE(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const { endpoint } = await req.json().catch(() => ({}));
  if (typeof endpoint !== "string") return bad();
  await prisma.pushSubscription.deleteMany({ where: { endpoint } });
  return Response.json({ success: true });
}
