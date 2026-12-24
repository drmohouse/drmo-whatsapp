"use client";

import { useState } from "react";
import { Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TemplateSend } from "./template-send";

// A business cannot open a chat with free text, so a new conversation starts with a template.
export function NewChatSheet({ open, onClose, onStarted }: { open: boolean; onClose: () => void; onStarted: (phone: string) => Promise<void> }) {
  const [phone, setPhone] = useState("");
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-5">
          <SheetTitle>New conversation</SheetTitle>
          <SheetDescription>Enter a number with its country code. An approved template opens the chat.</SheetDescription>
        </SheetHeader>
        <TemplateSend phone={digits} onClose={onClose} onSent={async () => { setPhone(""); await onStarted(digits); }}>
          <div className="relative">
            <Phone className="pointer-events-none absolute inset-s-2.5 top-2.5 size-3.5 text-muted-foreground" aria-hidden />
            <Input type="tel" inputMode="tel" aria-label="Phone number" placeholder="+20 1XX XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} className="ps-8" />
          </div>
        </TemplateSend>
      </SheetContent>
    </Sheet>
  );
}
