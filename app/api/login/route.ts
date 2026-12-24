import { NextResponse } from "next/server";
import { COOKIE, passwordMatches } from "@/lib/auth";
import { CHALLENGE_COOKIE, CODE_TTL_S, otpPhone, sendLoginCode } from "@/lib/otp";
import { allowLogin, clientIp } from "@/lib/rate-limit";

// Step one: the password. It only earns a code on WhatsApp, never a session.
export async function POST(req: Request) {
  // Every attempt counts, right or wrong, so this also caps how many codes can be sent.
  if (!(await allowLogin(clientIp(req)))) {
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }

  const { password } = await req.json().catch(() => ({ password: "" }));
  if (typeof password !== "string" || !passwordMatches(password)) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  let challenge: string;
  try {
    challenge = await sendLoginCode();
  } catch (err) {
    console.error("Login code was not sent", err);
    return NextResponse.json({ error: "Could not send the code on WhatsApp. Try again." }, { status: 502 });
  }

  const res = NextResponse.json({ sentTo: `•••• ${otpPhone().slice(-4)}` });
  res.cookies.set({
    name: CHALLENGE_COOKIE,
    value: challenge,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: CODE_TTL_S,
    path: "/api/login",
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete(COOKIE);
  return res;
}
