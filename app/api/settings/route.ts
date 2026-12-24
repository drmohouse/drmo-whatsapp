import { guard } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getReceiptMode, RECEIPT_MODES } from "@/lib/receipts";

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return Response.json({ receiptMode: await getReceiptMode() });
}

export async function PUT(req: Request) {
  const denied = await guard();
  if (denied) return denied;
  const { receiptMode } = await req.json().catch(() => ({}));
  if (!RECEIPT_MODES.includes(receiptMode)) return Response.json({ error: "Unknown option." }, { status: 400 });
  await prisma.setting.upsert({
    where: { key: "receiptMode" },
    update: { value: receiptMode },
    create: { key: "receiptMode", value: receiptMode },
  });
  return Response.json({ success: true });
}
