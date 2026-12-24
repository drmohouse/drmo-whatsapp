import { generateVAPIDKeys, sendNotification } from "web-push";
import { prisma } from "./db";

type Keys = { publicKey: string; privateKey: string };

/** The server's push identity. Created once and kept in the database, so there is nothing to configure. */
export async function vapidKeys(): Promise<Keys> {
  const find = () => prisma.setting.findUnique({ where: { key: "vapid" } });
  let row = await find();
  if (!row) {
    await prisma.setting.createMany({
      data: [{ key: "vapid", value: JSON.stringify(generateVAPIDKeys()) }],
      skipDuplicates: true,
    });
    row = await find();
  }
  return JSON.parse(row!.value) as Keys;
}

export async function notifyAll(notification: { title: string; body: string; chatId: string }) {
  const subscriptions = await prisma.pushSubscription.findMany();
  if (subscriptions.length === 0) return;
  const keys = await vapidKeys();
  const options = {
    vapidDetails: { subject: "https://drmo-whatsapp.vercel.app", ...keys },
    TTL: 24 * 60 * 60,
    timeout: 5000,
  };

  await Promise.all(
    subscriptions.map(async ({ endpoint, p256dh, auth }) => {
      try {
        await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(notification), options);
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        // The browser dropped this subscription.
        if (status === 404 || status === 410) await prisma.pushSubscription.deleteMany({ where: { endpoint } });
        else console.error("Push not delivered", status ?? err);
      }
    }),
  );
}
