"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { StatMessage } from "./overview";

const SERIES = [
  { key: "in", label: "Received", color: "bg-(--series-in)" },
  { key: "out", label: "Sent", color: "bg-(--series-out)" },
] as const;

export function VolumeChart({ messages }: { messages: StatMessage[] }) {
  const [active, setActive] = useState<number | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const mine = messages.filter((m) => new Date(m.timestamp).toDateString() === date.toDateString());
    return {
      name: date.toLocaleDateString([], { weekday: "short" }),
      in: mine.filter((m) => m.direction === "INBOUND").length,
      out: mine.filter((m) => m.direction === "OUTBOUND").length,
    };
  });
  const max = Math.max(1, ...days.flatMap((d) => [d.in, d.out]));
  const shown = active === null ? null : days[active];

  return (
    <section className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Messages, last 7 days</h3>
        <div className="flex gap-3 text-xs text-muted-foreground">
          {SERIES.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-sm", s.color)} />{s.label}</span>
          ))}
        </div>
      </div>
      <p className="mt-1 h-4 text-xs text-muted-foreground" aria-live="polite">
        {shown ? `${shown.name}: ${shown.in} received, ${shown.out} sent` : `Peak: ${max} in a day`}
      </p>
      <div className="mt-2 flex h-36 gap-2 border-b border-border" onMouseLeave={() => setActive(null)}>
        {days.map((d, i) => (
          <button key={i} type="button" aria-label={`${d.name}: ${d.in} received, ${d.out} sent`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)} className={cn("flex h-full flex-1 items-end justify-center gap-0.5 rounded-t-md", active === i && "bg-muted")}>
            {SERIES.map((s) => (
              <span key={s.key} className={cn("w-full max-w-4 rounded-t", s.color)} style={{ height: `${(d[s.key] / max) * 100}%` }} />
            ))}
          </button>
        ))}
      </div>
      <div className="mt-1 flex gap-2 text-center text-[11px] text-muted-foreground">
        {days.map((d, i) => <span key={i} className="flex-1">{d.name}</span>)}
      </div>
    </section>
  );
}
