"use client";

import { useState } from "react";
import { Loader2, MessageSquare } from "lucide-react";
import { api } from "@/components/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setPending(true);
    try {
      await api("/api/login", { method: "POST", body: JSON.stringify({ password }) });
      window.location.assign("/");
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }

  return (
    <main className="flex h-full items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl bg-card p-6 ring-1 ring-foreground/10">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-foreground text-background">
            <MessageSquare className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-base font-medium leading-snug">DRMO WhatsApp</h1>
            <p className="text-xs text-muted-foreground">Sign in to the inbox</p>
          </div>
        </div>
        <Input name="password" type="password" required autoFocus aria-label="Password" placeholder="Password" />
        {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger-soft-foreground">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Log in
        </Button>
      </form>
    </main>
  );
}
