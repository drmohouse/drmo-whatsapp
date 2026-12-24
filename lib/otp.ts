import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { prisma } from "./db";
import { sendToMeta } from "./meta";

export const CHALLENGE_COOKIE = "wa_challenge";
export const CODE_TTL_S = 5 * 60;
const MAX_TRIES = 5;

export const otpPhone = () => (process.env.LOGIN_OTP_PHONE ?? "201090281577").replace(/\D/g, "");

const hash = (id: string, code: string) =>
  createHmac("sha256", process.env.APP_PASSWORD!).update(`${id}:${code}`).digest("hex");

/** Sends a fresh code over WhatsApp and returns the id of the challenge it answers. */
export async function sendLoginCode(): Promise<string> {
  const id = randomUUID();
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");

  await prisma.loginCode.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await prisma.loginCode.create({
    data: { id, codeHash: hash(id, code), expiresAt: new Date(Date.now() + CODE_TTL_S * 1000) },
  });

  // "verify_account" is Meta's approved authentication template: the code goes in the body and
  // again in the copy-code button.
  await sendToMeta({
    to: otpPhone(),
    type: "template",
    template: {
      name: process.env.META_WHATSAPP_OTP_TEMPLATE ?? "verify_account",
      language: { code: process.env.META_WHATSAPP_OTP_TEMPLATE_LANG ?? "ar" },
      components: [
        { type: "body", parameters: [{ type: "text", text: code }, { type: "text", text: "DRMO WhatsApp" }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
      ],
    },
  });
  return id;
}

export type CodeResult = "ok" | "wrong" | "expired";

export async function checkLoginCode(id: string, code: string): Promise<CodeResult> {
  // Counting the try and testing the limit in one statement stops parallel guessing.
  const { count } = await prisma.loginCode.updateMany({
    where: { id, attempts: { lt: MAX_TRIES }, expiresAt: { gt: new Date() } },
    data: { attempts: { increment: 1 } },
  });
  if (count === 0) return "expired";

  const row = await prisma.loginCode.findUnique({ where: { id }, select: { codeHash: true } });
  if (!row || !timingSafeEqual(Buffer.from(row.codeHash), Buffer.from(hash(id, code)))) return "wrong";

  // A code works once.
  const used = await prisma.loginCode.deleteMany({ where: { id } });
  return used.count === 1 ? "ok" : "expired";
}
