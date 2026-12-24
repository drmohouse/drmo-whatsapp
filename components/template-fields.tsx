"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { Template } from "@/lib/meta";
import { cn } from "@/lib/utils";
import { usePoll } from "./use-poll";

const NO_TEMPLATES: Template[] = [];
const keyOf = (t: Template) => `${t.name}:${t.language}`;
const fill = (t: Template, values: string[]) =>
  t.params.reduce((text, key, i) => text.replaceAll(new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "g"), () => values[i]?.trim() || `{{${key}}}`), t.body);

export function useTemplateChoice() {
  const [picked, setPicked] = useState<Template | null>(null);
  const [values, setValues] = useState<string[]>([]);
  return {
    picked,
    values,
    setValues,
    choose: (t: Template | null) => { setPicked(t); setValues(t ? t.params.map(() => "") : []); },
    complete: !!picked && values.every((v) => v.trim()),
    payload: picked && { name: picked.name, language: picked.language, values },
  };
}

export function TemplateFields({ choice }: { choice: ReturnType<typeof useTemplateChoice> }) {
  const { data: templates, loaded, error } = usePoll("/api/templates", NO_TEMPLATES, 300_000);
  const { picked, values, setValues, choose } = choice;

  if (error) return <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger-soft-foreground">{error}</p>;
  if (!loaded) return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />)}</div>;
  if (templates.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <FileText className="size-4 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">No approved templates</p>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-2" role="listbox" aria-label="Templates">
        {templates.map((t) => {
          const on = !!picked && keyOf(picked) === keyOf(t);
          return (
            <li key={keyOf(t)}>
              <button type="button" role="option" aria-selected={on} onClick={() => choose(t)} className={cn("w-full cursor-pointer rounded-xl bg-card p-3 text-start transition-all", on ? "ring-2 ring-foreground" : "ring-1 ring-foreground/10 hover:ring-foreground/30")}>
                <span className="mb-1 flex items-center gap-2">
                  <span className="truncate font-mono text-xs font-medium">{t.name}</span>
                  <span className="rounded-full bg-muted px-1.5 text-[10px] font-medium text-muted-foreground">{t.language}</span>
                </span>
                <span className="line-clamp-3 text-xs leading-relaxed text-muted-foreground" dir="auto">{t.body}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {picked && (
        <div className="space-y-3 rounded-xl bg-muted p-3">
          {picked.params.map((param, i) => (
            <Input key={`${keyOf(picked)}:${param}`} dir="auto" aria-label={`{{${param}}}`} placeholder={`{{${param}}}`} className="bg-card" value={values[i] ?? ""} onChange={(e) => setValues(values.map((v, j) => (j === i ? e.target.value : v)))} />
          ))}
          <div dir="auto" className="rounded-2xl rounded-tl-sm bg-card p-3 text-[13px] leading-relaxed ring-1 ring-foreground/10">
            <p className="whitespace-pre-wrap">{fill(picked, values)}</p>
          </div>
        </div>
      )}
    </>
  );
}
