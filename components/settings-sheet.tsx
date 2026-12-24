"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { ReceiptMode } from "@/lib/receipts";
import { cn } from "@/lib/utils";
import { api } from "./api";
import { currentSubscription, disablePush, enablePush, pushSupported } from "./push";

const MODES: { id: ReceiptMode; label: string; hint: string }[] = [
  { id: "ALWAYS", label: "When I open the chat", hint: "The customer sees blue ticks as soon as you read." },
  { id: "ON_REPLY", label: "Only after I reply", hint: "Read in private. Blue ticks appear once you answer." },
  { id: "NEVER", label: "Never", hint: "Customers do not see that you read their messages." },
];

const heading = "text-[10px] font-semibold uppercase tracking-wider text-muted-foreground";

function Body() {
  const [mode, setMode] = useState<ReceiptMode | null>(null);
  const [alerts, setAlerts] = useState<boolean | null>(null);
  const [supported, setSupported] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSupported(pushSupported());
    api<{ receiptMode: ReceiptMode }>("/api/settings").then((s) => setMode(s.receiptMode), (e) => setError(e.message));
    currentSubscription().then((s) => setAlerts(!!s), () => setAlerts(false));
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const choose = (next: ReceiptMode) =>
    run(async () => {
      await api("/api/settings", { method: "PUT", body: JSON.stringify({ receiptMode: next }) });
      setMode(next);
    });

  const toggleAlerts = () =>
    run(async () => {
      await (alerts ? disablePush() : enablePush());
      setAlerts(!alerts);
    });

  return (
    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
      {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger-soft-foreground">{error}</p>}

      <section className="space-y-2">
        <h3 className={heading}>When customers see blue ticks</h3>
        <div role="radiogroup" aria-label="Read receipts" className="space-y-2">
          {MODES.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} disabled={busy || mode === null} onClick={() => choose(m.id)} className={cn("flex w-full items-start gap-3 rounded-xl bg-card p-3 text-start transition-all", mode === m.id ? "ring-2 ring-foreground" : "ring-1 ring-foreground/10 hover:ring-foreground/30")}>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{m.label}</span>
                <span className="block text-xs text-muted-foreground">{m.hint}</span>
              </span>
              {mode === m.id && <Check className="size-4 shrink-0" aria-hidden />}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className={heading}>Alerts on this device</h3>
        <p className="text-xs text-muted-foreground">Get a notification for new messages, even when this site is closed.</p>
        {supported ? (
          <Button variant={alerts ? "outline" : "default"} className="w-full" disabled={busy || alerts === null} onClick={toggleAlerts}>
            {busy ? <Loader2 className="animate-spin" /> : alerts ? <BellOff /> : <Bell />}
            {alerts ? "Turn off alerts" : "Turn on alerts"}
          </Button>
        ) : (
          <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning-soft-foreground">
            This browser cannot show alerts. On iPhone, open Share, choose Add to Home Screen, then turn them on from the installed app.
          </p>
        )}
      </section>
    </div>
  );
}

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-sm">
        <SheetHeader className="border-b border-border p-5">
          <SheetTitle>Settings</SheetTitle>
          <SheetDescription>Read receipts apply to everyone using this inbox. Alerts are per device.</SheetDescription>
        </SheetHeader>
        <Body />
      </SheetContent>
    </Sheet>
  );
}
