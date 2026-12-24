"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SheetFooter } from "@/components/ui/sheet";
import { api } from "./api";
import { TemplateFields, useTemplateChoice } from "./template-fields";

type Props = { phone: string; onClose: () => void; onSent: () => Promise<void>; children?: React.ReactNode };

// The body and footer shared by both template sheets. It mounts when a sheet opens, so it starts blank.
export function TemplateSend({ phone, onClose, onSent, children }: Props) {
  const choice = useTemplateChoice();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    setPending(true);
    setError("");
    try {
      await api("/api/send", { method: "POST", body: JSON.stringify({ phone, template: choice.payload }) });
      onClose();
      await onSent();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        {children}
        <TemplateFields choice={choice} />
        {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger-soft-foreground">{error}</p>}
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t border-border p-4">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button disabled={!choice.complete || phone.length < 8 || pending} onClick={send}>
          {pending && <Loader2 className="animate-spin" />} Send template
        </Button>
      </SheetFooter>
    </>
  );
}
