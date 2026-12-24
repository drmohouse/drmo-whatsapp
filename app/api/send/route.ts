import { guard } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { listTemplates, sendToMeta } from "@/lib/meta";
import { afterReply } from "@/lib/receipts";
import { chatIdFor, saveMessage } from "@/lib/store";

const bad = (error: string) => Response.json({ error }, { status: 400 });

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const input = await req.json().catch(() => null);
  const phone = String(input?.phone ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (phone.length < 8 || phone.length > 15) return bad("Enter the number with its country code.");

  try {
    let body: string;
    let message: Record<string, unknown>;
    let replyToId: string | null = null;

    if (input.template) {
      const chat = await prisma.chat.findUnique({
        where: { id: chatIdFor(phone) },
        select: { optedOut: true },
      });
      if (chat?.optedOut) return bad("This number asked to stop receiving messages.");

      const template = (await listTemplates()).find(
        (t) => t.name === input.template.name && t.language === input.template.language,
      );
      if (!template) return bad("Unknown template.");
      const values: string[] = template.params.map((_, i) => String(input.template.values?.[i] ?? "").trim());
      if (values.some((v) => !v)) return bad("Fill in every template field.");

      body = template.params.reduce(
        (text, key, i) => text.replaceAll(new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "g"), () => values[i]),
        template.body,
      );
      message = {
        to: phone,
        type: "template",
        template: {
          name: template.name,
          language: { code: template.language },
          ...(values.length && {
            components: [
              {
                type: "body",
                parameters: values.map((text, i) => ({
                  type: "text",
                  text,
                  ...(template.named && { parameter_name: template.params[i] }),
                })),
              },
            ],
          }),
        },
      };
    } else {
      body = String(input.text ?? "").trim();
      if (!body) return bad("Message is empty.");
      message = { to: phone, type: "text", text: { body } };
      if (input.replyToId) {
        const quoted = await prisma.message.findFirst({
          where: { id: String(input.replyToId), chatId: chatIdFor(phone) },
          select: { id: true },
        });
        if (!quoted) return bad("The message you are replying to is not in this chat.");
        replyToId = quoted.id;
        message.context = { message_id: quoted.id };
      }
    }

    const id = await sendToMeta(message);
    await saveMessage({ phone }, { id, body, direction: "OUTBOUND", timestamp: new Date(), replyToId });
    // A template is outreach, not an answer to what the customer wrote.
    if (!input.template) await afterReply(chatIdFor(phone));
    return Response.json({ success: true });
  } catch (err) {
    return bad(err instanceof Error ? err.message : "Could not send.");
  }
}
