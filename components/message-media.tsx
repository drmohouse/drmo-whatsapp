"use client";

import { useEffect, useState } from "react";
import { FileText, ImageOff, X, ZoomIn } from "lucide-react";
import type { Message } from "@/lib/types";
import { MessageText } from "./message-text";

export type LightboxItem = { src: string; caption?: string };

export function Lightbox({ item, onClose }: { item: LightboxItem; onClose: () => void }) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Media viewer" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm" onClick={onClose}>
      <button type="button" onClick={onClose} aria-label="Close" className="absolute end-3 top-3 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20">
        <X className="size-5" />
      </button>
      <div className="flex max-h-full max-w-full flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.src} alt="" className="max-h-[80dvh] max-w-full rounded-xl object-contain" />
        {item.caption && <p className="max-w-lg text-center text-sm text-white/75">{item.caption}</p>}
      </div>
    </div>
  );
}

export function MediaPreview({ msg, onZoom, highlight, active }: { msg: Message; onZoom: (item: LightboxItem) => void; highlight?: string; active?: boolean }) {
  const [gone, setGone] = useState(false);
  if (!msg.mediaType) return <MessageText text={msg.body} highlight={highlight} active={active} />;

  const src = `/api/media/${encodeURIComponent(msg.id)}`;
  const caption = msg.body && msg.body !== msg.fileName ? msg.body : undefined;
  let media: React.ReactNode;

  if (gone) {
    media = <p className="flex items-center gap-2 text-xs opacity-70"><ImageOff className="size-4" aria-hidden /> Attachment no longer available</p>;
  } else if (msg.mediaType === "image" || msg.mediaType === "sticker") {
    media = (
      <button type="button" className="group relative block cursor-zoom-in overflow-hidden rounded-lg" onClick={() => onZoom({ src, caption })} aria-label="Open image">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" onError={() => setGone(true)} className="max-h-64 min-h-24 w-full max-w-[min(15rem,70vw)] rounded-lg object-cover" />
        <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/25">
          <ZoomIn className="size-6 text-white opacity-0 drop-shadow transition-opacity group-hover:opacity-100" />
        </span>
      </button>
    );
  } else if (msg.mediaType === "video") {
    media = <video src={src} controls preload="metadata" onError={() => setGone(true)} className="max-w-[min(17rem,70vw)] rounded-lg" />;
  } else if (msg.mediaType === "audio") {
    media = <audio src={src} controls preload="none" onError={() => setGone(true)} className="h-10 w-[min(16rem,70vw)]" />;
  } else {
    media = (
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-current/10"><FileText className="size-4" /></span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{msg.fileName ?? "Document"}</p>
          <a href={src} className="text-[11px] underline opacity-75">Download</a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {media}
      {caption && <MessageText text={caption} highlight={highlight} active={active} />}
    </div>
  );
}

export function ReplyQuote({ quoted, onDark, onJump }: { quoted?: Message; onDark?: boolean; onJump: (id: string) => void }) {
  const tone = onDark ? "border-background/50 bg-background/10" : "border-foreground/30 bg-foreground/5";
  if (!quoted) return <div className={`mb-1.5 rounded-md border-s-2 px-2 py-1 text-[11px] opacity-70 ${tone}`}>Earlier message</div>;
  return (
    <button type="button" onClick={() => onJump(quoted.id)} aria-label="Jump to the original message" className={`mb-1.5 block w-full cursor-pointer rounded-md border-s-2 px-2 py-1 text-start text-[11px] ${tone}`}>
      <p className="mb-0.5 font-semibold opacity-80">{quoted.direction === "OUTBOUND" ? "You" : "Them"}</p>
      <p dir="auto" className="truncate opacity-80">{quoted.body || quoted.fileName || "Attachment"}</p>
    </button>
  );
}
