"use client";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TemplateSend } from "./template-send";

export function TemplatePicker({ open, phone, onClose, onSent }: { open: boolean; phone: string; onClose: () => void; onSent: () => Promise<void> }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-5">
          <SheetTitle>Send a template</SheetTitle>
          <SheetDescription>Templates can be sent at any time, including after the 24 hour window has closed.</SheetDescription>
        </SheetHeader>
        <TemplateSend phone={phone} onClose={onClose} onSent={onSent} />
      </SheetContent>
    </Sheet>
  );
}
