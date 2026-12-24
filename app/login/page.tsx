import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in · DRMO WhatsApp" };

export default function LoginPage() {
  return (
    <main className="flex min-h-full flex-col lg:flex-row">
      <section className="relative flex shrink-0 flex-col justify-between gap-6 overflow-hidden bg-[#111110] p-6 text-white lg:w-[46%] lg:p-12">
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -start-32 size-[28rem] rounded-full bg-(--brand) opacity-25 blur-[110px]" />
        <div className="relative flex items-center gap-3">
          <Logo className="h-7 w-auto lg:h-8" />
          <span className="rounded-full bg-(--brand) px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">Inbox</span>
        </div>
        <div className="relative hidden max-w-md space-y-3 lg:block">
          <p className="text-4xl font-semibold leading-tight tracking-tight">Every patient conversation, in one place.</p>
          <p className="text-sm text-white/60">Read and answer the clinic&apos;s WhatsApp messages.</p>
        </div>
        <p className="relative hidden text-xs text-white/40 lg:block">Private access. Protected by a WhatsApp code.</p>
      </section>

      <section className="relative flex flex-1 items-center justify-center p-6">
        <ThemeToggle className="absolute end-4 top-4" />
        <LoginForm />
      </section>
    </main>
  );
}
