import { guard } from "@/lib/auth";
import { sendToMeta, uploadMedia } from "@/lib/meta";
import { afterReply } from "@/lib/receipts";
import { chatIdFor, saveMessage } from "@/lib/store";

// Vercel rejects request bodies above 4.5 MB.
const MAX_BYTES = 4 * 1024 * 1024;

const bad = (error: string) => Response.json({ error }, { status: 400 });

export async function POST(req: Request) {
  const denied = await guard();
  if (denied) return denied;

  const form = await req.formData();
  const file = form.get("file");
  const phone = String(form.get("phone") ?? "").replace(/\D/g, "");
  if (!(file instanceof File) || !phone) return bad("Missing file or number.");
  if (file.size > MAX_BYTES) return bad("File is larger than 4 MB.");

  const type = /^image\/(jpeg|png)$/.test(file.type)
    ? "image"
    : file.type === "video/mp4"
      ? "video"
      : /^audio\/(aac|amr|mpeg|mp4|ogg)/.test(file.type)
        ? "audio"
        : "document";

  // WhatsApp does not show captions on audio.
  const caption = type === "audio" ? "" : String(form.get("caption") ?? "").trim();

  try {
    const mediaId = await uploadMedia(file);
    const id = await sendToMeta({
      to: phone,
      type,
      [type]: {
        id: mediaId,
        ...(caption && { caption }),
        ...(type === "document" && { filename: file.name }),
      },
    });
    await saveMessage(
      { phone },
      {
        id,
        body: caption || (type === "document" ? file.name : ""),
        direction: "OUTBOUND",
        timestamp: new Date(),
        mediaType: type,
        mediaFileId: mediaId,
        mediaMimeType: file.type,
        fileName: file.name,
      },
    );
    await afterReply(chatIdFor(phone));
    return Response.json({ success: true });
  } catch (err) {
    return bad(err instanceof Error ? err.message : "Could not send the file.");
  }
}
