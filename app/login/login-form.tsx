"use client";

import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { api } from "@/components/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const RESEND_AFTER_S = 30;

export function LoginForm() {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null); // set once the code step begins
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  }

  function startCountdown() {
    setWait(RESEND_AFTER_S);
    const timer = setInterval(() => setWait((s) => {
      if (s <= 1) clearInterval(timer);
      return s - 1;
    }), 1000);
  }

  const requestCode = () =>
    run(async () => {
      const data = await api<{ sentTo: string }>("/api/login", { method: "POST", body: JSON.stringify({ password }) });
      setSentTo(data.sentTo);
      setCode("");
      startCountdown();
    });

  const verify = (value: string) =>
    run(async () => {
      await api("/api/login/verify", { method: "POST", body: JSON.stringify({ code: value }) });
      window.location.assign("/");
    });

  const problem = error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger-soft-foreground">{error}</p>;

  return (
    <div className="w-full max-w-sm space-y-6 rounded-xl bg-card p-6 ring-1 ring-foreground/10 sm:p-8">
      <div className="flex gap-1.5" aria-hidden>
        <span className="h-1 flex-1 rounded-full bg-(--brand)" />
        <span className={`h-1 flex-1 rounded-full ${sentTo ? "bg-(--brand)" : "bg-muted"}`} />
      </div>

      {sentTo ? (
        <form onSubmit={(e) => { e.preventDefault(); verify(code); }} className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight">Check your WhatsApp</h1>
            <p className="text-sm text-muted-foreground">We sent a 6-digit code to <span dir="ltr">{sentTo}</span>.</p>
          </div>
          <Input
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="6-digit code"
            placeholder="000000"
            value={code}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(digits);
              if (digits.length === 6 && !pending) verify(digits);
            }}
            className="h-14 text-center font-mono text-2xl tracking-[0.5em] md:text-2xl"
          />
          {problem}
          <Button type="submit" size="lg" className="w-full" disabled={pending || code.length !== 6}>
            {pending && <Loader2 className="animate-spin" />} Verify
          </Button>
          <div className="flex items-center justify-between">
            <Button type="button" variant="ghost" size="sm" onClick={() => { setSentTo(null); setError(""); }}><ArrowLeft /> Back</Button>
            <Button type="button" variant="link" size="sm" disabled={pending || wait > 0} onClick={requestCode}>
              {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
            </Button>
          </div>
        </form>
      ) : (
        <form method="post" onSubmit={(e) => { e.preventDefault(); requestCode(); }} className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
            <p className="text-sm text-muted-foreground">Enter the inbox password.</p>
          </div>
          <div className="relative">
            <Input type={show ? "text" : "password"} required autoFocus autoComplete="current-password" aria-label="Password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-10 pe-10" />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute end-3 top-3 text-muted-foreground hover:text-foreground">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {problem}
          <Button type="submit" size="lg" className="w-full" disabled={pending || !password}>
            {pending && <Loader2 className="animate-spin" />} Continue
          </Button>
        </form>
      )}
    </div>
  );
}
