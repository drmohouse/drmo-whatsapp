import { NextResponse } from "next/server";
import { COOKIE, newSession, passwordMatches } from "@/lib/auth";
import { allowLogin, clearAttempts, clientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!(await allowLogin(ip))) {
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }

  const { password } = await req.json().catch(() => ({ password: "" }));
  if (typeof password !== "string" || !passwordMatches(password)) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }
  await clearAttempts(ip);
  const res = NextResponse.json({ success: true });
  res.cookies.set(newSession());
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete(COOKIE);
  return res;
}
