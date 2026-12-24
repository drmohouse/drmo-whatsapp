"use client";

import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = { query: string; onQuery: (q: string) => void; index: number; total: number; onStep: (by: number) => void; onClose: () => void };

export function ThreadSearch({ query, onQuery, index, total, onStep, onClose }: Props) {
  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-border bg-card px-3 py-2">
      <Input
        autoFocus
        dir="auto"
        aria-label="Search in conversation"
        placeholder="Search in this conversation…"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onStep(e.shiftKey ? -1 : 1);
          if (e.key === "Escape") onClose();
        }}
      />
      <span className="w-14 shrink-0 text-center text-xs tabular-nums text-muted-foreground">{total ? `${index + 1}/${total}` : "0"}</span>
      <Button variant="ghost" size="icon-sm" aria-label="Older match" disabled={!total} onClick={() => onStep(1)}><ChevronUp /></Button>
      <Button variant="ghost" size="icon-sm" aria-label="Newer match" disabled={!total} onClick={() => onStep(-1)}><ChevronDown /></Button>
      <Button variant="ghost" size="icon-sm" aria-label="Close search" onClick={onClose}><X /></Button>
    </div>
  );
}
