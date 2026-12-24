import { createHmac, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "wa_session_2fa";
const MAX_AGE_S = 7 * 24 * 60 * 60;

const sha = (value: string) => createHash("sha256").update(value).digest();

export function passwordMatches(given: string): boolean {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return false;
  return timingSafeEqual(sha(given), sha(expected));
}

const sign = (expires: string) =>
  createHmac("sha256", process.env.APP_PASSWORD!).update(expires).digest("hex");

export function newSession() {
  const expires = String(Date.now() + MAX_AGE_S * 1000);
  return {
    name: COOKIE,
    value: `${expires}.${sign(expires)}`,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    maxAge: MAX_AGE_S,
    path: "/",
  };
}

export async function isLoggedIn(): Promise<boolean> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value || !process.env.APP_PASSWORD) return false;
  const [expires, signature] = value.split(".");
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  return timingSafeEqual(sha(signature), sha(sign(expires)));
}

/** Returns a 401 response when not logged in, otherwise null. */
export async function guard(): Promise<Response | null> {
  return (await isLoggedIn())
    ? null
    : Response.json({ error: "Not logged in." }, { status: 401 });
}
