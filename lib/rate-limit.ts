import { prisma } from "./db";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

// Vercel sets x-real-ip itself, so a caller cannot choose it.
export const clientIp = (req: Request) =>
  req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

/**
 * Counts a login attempt and says whether it may go ahead. One statement does both, so
 * parallel requests cannot slip past the limit.
 */
export async function allowLogin(ip: string): Promise<boolean> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + WINDOW_MS);
  const [row] = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO login_attempts AS a (ip, count, "resetAt") VALUES (${ip}, 1, ${resetAt})
    ON CONFLICT (ip) DO UPDATE SET
      count = CASE WHEN a."resetAt" < ${now} THEN 1 ELSE a.count + 1 END,
      "resetAt" = CASE WHEN a."resetAt" < ${now} THEN ${resetAt} ELSE a."resetAt" END
    RETURNING count`;
  return row.count <= MAX_ATTEMPTS;
}

export async function clearAttempts(ip: string) {
  await prisma.loginAttempt.deleteMany({ where: { ip } });
}
