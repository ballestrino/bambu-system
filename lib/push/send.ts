import "server-only";

import { sendNotification, WebPushError } from "web-push";

import { db } from "@/lib/db";

// Web Push con claves VAPID (variables de entorno). Sin claves no se manda
// nada: los avisos quedan apagados y el resto funciona igual.
export type PushPayload = {
  title: string;
  body: string;
  // Lo que abre el aviso al tocarlo.
  url: string;
  // Un aviso nuevo con el mismo tag reemplaza al anterior.
  tag?: string;
};

const readVapid = () => {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return null;
  // Apple pide un mailto: o una dirección https.
  const subject = process.env.VAPID_SUBJECT || process.env.NEXT_PUBLIC_BASE_URL || "https://gestion.bambu-servicios.com";
  return { publicKey, privateKey, subject };
};

export const isPushConfigured = () => readVapid() !== null;

// Una hora: si el aparato está apagado más que eso, el aviso ya no sirve.
const TTL_SECONDS = 60 * 60;

// 404 y 410: el aparato ya no acepta avisos (app borrada, permiso quitado).
const isGone = (error: unknown) =>
  error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410);

// A todos los aparatos del usuario. Devuelve a cuántos llegó al servicio de
// avisos; las suscripciones vencidas se borran.
export const sendPushToUser = async (userId: string, payload: PushPayload) => {
  const vapid = readVapid();
  if (!vapid) return 0;
  const subscriptions = await db.pushSubscription.findMany({
    where: { userId },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });
  const results = await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await sendNotification(
          { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
          JSON.stringify(payload),
          { vapidDetails: vapid, TTL: TTL_SECONDS, urgency: "high" }
        );
        await db.pushSubscription.update({ where: { id: subscription.id }, data: { lastSentAt: new Date() } });
        return true;
      } catch (error) {
        if (isGone(error)) {
          await db.pushSubscription.deleteMany({ where: { id: subscription.id } });
        } else {
          console.error("Push send failed:", error);
        }
        return false;
      }
    })
  );
  return results.filter(Boolean).length;
};
