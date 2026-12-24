import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { newSession } from "@/lib/auth";
import { CHALLENGE_COOKIE, checkLoginCode } from "@/lib/otp";
import { clearAttempts, clientIp } from "@/lib/rate-limit";

// Step two: the code from WhatsApp.
export async function POST(req: Request) {
  const challenge = (await cookies()).get(CHALLENGE_COOKIE)?.value;
  const { code } = await req.json().catch(() => ({ code: "" }));
  const result = challenge && typeof code === "string" ? await checkLoginCode(challenge, code) : "expired";

  if (result !== "ok") {
    const error = result === "wrong" ? "Wrong code." : "This code has expired. Ask for a new one.";
    return NextResponse.json({ error }, { status: 401 });
  }

  await clearAttempts(clientIp(req));
  const res = NextResponse.json({ success: true });
  res.cookies.set(newSession());
  res.cookies.set({ name: CHALLENGE_COOKIE, value: "", maxAge: 0, path: "/api/login" });
  return res;
}
