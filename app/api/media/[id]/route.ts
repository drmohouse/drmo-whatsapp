import { guard } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { graph } from "@/lib/meta";

// Meta's media URLs expire within minutes and need the token, so the file is relayed from here.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard();
  if (denied) return denied;
  const { id } = await params;
  const message = await prisma.message.findUnique({
    where: { id },
    select: { mediaFileId: true, mediaMimeType: true, fileName: true },
  });
  if (!message?.mediaFileId) return new Response("Not found", { status: 404 });

  try {
    const { url } = await graph<{ url: string }>(message.mediaFileId);
    const file = await fetch(url, {
      headers: { Authorization: `Bearer ${process.env.META_WHATSAPP_TOKEN}` },
      cache: "no-store",
    });
    if (!file.ok) return new Response("Media is no longer available", { status: 410 });

    const mime = message.mediaMimeType ?? "application/octet-stream";
    // Customers choose the file type. Only these render in the page; the rest download.
    const inline = /^(image\/(jpeg|png|webp)|audio\/|video\/)/.test(mime);
    return new Response(file.body, {
      headers: {
        "Content-Type": inline ? mime : "application/octet-stream",
        "Content-Disposition": inline
          ? "inline"
          : `attachment; filename*=UTF-8''${encodeURIComponent(message.fileName ?? "file")}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Media is no longer available", { status: 410 });
  }
}
