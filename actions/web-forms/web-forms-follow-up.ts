"use server";

import { db } from "@/lib/db";
import { AdminAuthorizationError, requireAdminSession } from "@/lib/require-admin-session";
import { syncFollowUps, type FollowUpSyncOutcome } from "@/lib/web-forms/follow-up-sync";
import { setWebFormFollowUpSchema, syncWebFormFollowUpsSchema } from "@/schemas/web-forms";

// Seguimiento (feature 76): leer del buzón las respuestas de los clientes y
// marcar un seguimiento como atendido.
const toError = (error: unknown, fallback: string) => {
  if (error instanceof AdminAuthorizationError) return { error: error.message };
  console.error(`${fallback}:`, error);
  return { error: fallback };
};

// La pantalla y la barra lateral piden leer cada pocos minutos; con varias
// pestañas abiertas, una lectura por instancia cada 2 minutos alcanza. El botón
// de refrescar fuerza, pero se suma a una lectura en curso. Mientras espera,
// repite el último error: el aviso de la pantalla no desaparece solo.
const MIN_INTERVAL_MS = 2 * 60 * 1000;
const SYNC_ERROR = "No pude conectarme a contacto@ para buscar respuestas nuevas";
let lastRunAt = 0;
let lastError: string | null = null;
let running: Promise<FollowUpSyncOutcome> | null = null;

const runSync = () => {
  if (!running) {
    lastRunAt = Date.now();
    running = syncFollowUps()
      .catch((error): FollowUpSyncOutcome => {
        console.error(`${SYNC_ERROR}:`, error);
        return { error: SYNC_ERROR };
      })
      .then((outcome) => {
        lastError = "error" in outcome ? outcome.error : null;
        return outcome;
      })
      .finally(() => {
        running = null;
      });
  }
  return running;
};

type SyncResult = { stored: number; checked: number; skipped?: boolean } | { error: string };

export const syncWebFormFollowUps = async (input: unknown): Promise<SyncResult> => {
  try {
    await requireAdminSession();
    const { force } = syncWebFormFollowUpsSchema.parse(input ?? {});
    if (!force && !running && Date.now() - lastRunAt < MIN_INTERVAL_MS) {
      return lastError ? { error: lastError } : { stored: 0, checked: 0, skipped: true };
    }
    return await runSync();
  } catch (error) {
    return toError(error, SYNC_ERROR);
  }
};

export const setWebFormFollowUp = async (input: unknown): Promise<{ success: string } | { error: string }> => {
  try {
    const session = await requireAdminSession();
    const parsed = setWebFormFollowUpSchema.safeParse(input);
    if (!parsed.success) return { error: "Pedido inválido" };
    const { id, pending } = parsed.data;
    const { count } = await db.webFormSubmission.updateMany({
      where: { id, lastInboundAt: { not: null } },
      data: pending
        ? { followUpPending: true }
        : { followUpPending: false, handledById: session.user.id, handledAt: new Date() },
    });
    if (!count) return { error: "Ese formulario no tiene respuestas del cliente" };
    return { success: pending ? "Volvió a Por responder" : "Marcado como respondido" };
  } catch (error) {
    return toError(error, "No se pudo cambiar el seguimiento");
  }
};
