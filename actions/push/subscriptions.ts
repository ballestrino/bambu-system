"use server";

import { headers } from "next/headers";

import { AGENT_NAME } from "@/lib/agent/agent-name";
import { AGENT_PAGE_PATH } from "@/lib/agent/page-url";
import { db } from "@/lib/db";
import { isPushConfigured, sendPushToUser } from "@/lib/push/send";
import { AdminAuthorizationError, requireAdminSession } from "@/lib/require-admin-session";
import { pushEndpointSchema, pushSubscriptionSchema } from "@/schemas/push";

const actionError = (error: unknown, fallback: string) =>
  error instanceof AdminAuthorizationError ? error.message : fallback;

// Guarda el aparato que aceptó los avisos y le manda uno de prueba: así se ve
// enseguida si llegan. El mismo aparato con otra cuenta pasa a la nueva.
export const savePushSubscription = async (values: unknown) => {
  try {
    const session = await requireAdminSession();
    if (!isPushConfigured()) return { error: "Los avisos no están configurados en el servidor" };
    const parsed = pushSubscriptionSchema.safeParse(values);
    if (!parsed.success) return { error: "Suscripción inválida" };
    const { endpoint, keys } = parsed.data;
    const userAgent = (await headers()).get("user-agent")?.slice(0, 300) ?? null;
    await db.pushSubscription.upsert({
      where: { endpoint },
      create: { endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent, userId: session.user.id },
      update: { p256dh: keys.p256dh, auth: keys.auth, userAgent, userId: session.user.id },
    });
    const sent = await sendPushToUser(session.user.id, {
      title: "Avisos activados",
      body: `${AGENT_NAME} te va a avisar cuando termine una respuesta y no estés mirando.`,
      url: AGENT_PAGE_PATH,
      tag: "push-enabled",
    });
    return { success: "Avisos activados", sent };
  } catch (error) {
    console.error("Error saving push subscription:", error);
    return { error: actionError(error, "No se pudieron activar los avisos") };
  }
};

export const deletePushSubscription = async (endpoint: unknown) => {
  try {
    const session = await requireAdminSession();
    const parsed = pushEndpointSchema.safeParse(endpoint);
    if (!parsed.success) return { error: "Suscripción inválida" };
    await db.pushSubscription.deleteMany({ where: { endpoint: parsed.data, userId: session.user.id } });
    return { success: "Avisos desactivados" };
  } catch (error) {
    console.error("Error deleting push subscription:", error);
    return { error: actionError(error, "No se pudieron desactivar los avisos") };
  }
};
