import { createHmac, timingSafeEqual } from "node:crypto";
import { handleWebhook } from "@/lib/webhook";

// Meta's verification challenge.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const token = process.env.META_WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  if (token && params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === token) {
    return new Response(params.get("hub.challenge"));
  }
  return new Response("Forbidden", { status: 403 });
}

// No login here: the signature proves the request comes from Meta.
export async function POST(req: Request) {
  const secret = process.env.META_WHATSAPP_APP_SECRET;
  if (!secret) return new Response("Webhook is not configured", { status: 500 });

  const raw = Buffer.from(await req.arrayBuffer());
  const expected = Buffer.from(`sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`);
  const given = Buffer.from(req.headers.get("x-hub-signature-256") ?? "");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Invalid signature", { status: 403 });
  }

  await handleWebhook(JSON.parse(raw.toString("utf8")));
  return new Response("EVENT_RECEIVED");
}
