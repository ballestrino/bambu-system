import "server-only";

import { db } from "@/lib/db";

// Un turno corre en el servidor aunque el navegador se desconecte (el
// teléfono cambia de app, se cierra la pestaña): la conversación guarda cuál
// corre y el Stop llega por la base, no cortando la conexión.

// Más que el maxDuration de la ruta del chat (300 s): pasado esto, la función
// ya no existe aunque no haya podido limpiar la marca.
export const ACTIVE_TURN_STALE_MS = 6 * 60 * 1000;
const STOP_POLL_MS = 1000;
// Un Stop recién pedido tarda hasta un ciclo en cortar y otro poco en guardar:
// el mensaje siguiente lo espera en vez de rechazarse.
const STOPPING_WAIT_MS = 8000;
const STOPPING_POLL_MS = 300;

export const BUSY_TURN_ERROR = "Todavía está respondiendo el mensaje anterior. Esperá a que termine o detenelo.";

const staleBefore = () => new Date(Date.now() - ACTIVE_TURN_STALE_MS);

export const isTurnRunning = (startedAt: Date | null) =>
  startedAt !== null && startedAt > staleBefore();

const tryBegin = async (conversationId: string, turnId: string) => {
  const { count } = await db.agentConversation.updateMany({
    where: {
      id: conversationId,
      OR: [
        { activeTurnId: null },
        { activeTurnStartedAt: null },
        { activeTurnStartedAt: { lt: staleBefore() } },
      ],
    },
    data: { activeTurnId: turnId, activeTurnStartedAt: new Date(), stopRequestedAt: null, viewerAwayAt: null },
  });
  return count > 0;
};

const isStopping = async (conversationId: string) => {
  const row = await db.agentConversation.findUnique({
    where: { id: conversationId },
    select: { activeTurnId: true, stopRequestedAt: true },
  });
  return Boolean(row?.activeTurnId && row.stopRequestedAt);
};

// Toma la conversación para un turno. false si ya corre otro, aunque sea del
// mismo mensaje (reintentar mientras sigue respondiendo duplicaría el turno).
// Si el otro se está deteniendo, lo espera un momento.
export const beginActiveTurn = async (conversationId: string, turnId: string) => {
  if (await tryBegin(conversationId, turnId)) return true;
  const deadline = Date.now() + STOPPING_WAIT_MS;
  while (Date.now() < deadline && (await isStopping(conversationId))) {
    await new Promise((resolve) => setTimeout(resolve, STOPPING_POLL_MS));
    if (await tryBegin(conversationId, turnId)) return true;
  }
  return tryBegin(conversationId, turnId);
};

// Solo si sigue siendo este turno: uno nuevo no se pisa.
export const endActiveTurn = (conversationId: string, turnId: string) =>
  db.agentConversation.updateMany({
    where: { id: conversationId, activeTurnId: turnId },
    data: { activeTurnId: null, activeTurnStartedAt: null, stopRequestedAt: null, viewerAwayAt: null },
  });

// El navegador que espera el turno pasó a segundo plano (away) o volvió. Solo
// cuenta mientras corre un turno: es para avisar al terminar.
export const setViewerAway = async (conversationId: string, userId: string, away: boolean) => {
  const { count } = await db.agentConversation.updateMany({
    where: { id: conversationId, userId, activeTurnId: { not: null } },
    data: { viewerAwayAt: away ? new Date() : null },
  });
  return count > 0;
};

// Antes de liberar la conversación: ¿el que esperaba este turno se fue?
export const isViewerAway = async (conversationId: string, turnId: string) => {
  const row = await db.agentConversation.findFirst({
    where: { id: conversationId, activeTurnId: turnId },
    select: { viewerAwayAt: true },
  });
  return Boolean(row?.viewerAwayAt);
};

// El Stop del navegador, para el turno de ese mensaje (sin turnId, el que
// esté corriendo). false si no corre: puede no haber arrancado todavía.
export const requestTurnStop = async (conversationId: string, userId: string, turnId?: string) => {
  const { count } = await db.agentConversation.updateMany({
    where: { id: conversationId, userId, activeTurnId: turnId ?? { not: null } },
    data: { stopRequestedAt: new Date() },
  });
  return count > 0;
};

// Mira la marca de Stop mientras corre el turno y corta con el controller.
// cancel() la deja de mirar.
export const watchTurnStop = (conversationId: string, turnId: string, controller: AbortController) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancelled = false;
  const check = async () => {
    if (cancelled || controller.signal.aborted) return;
    try {
      const row = await db.agentConversation.findUnique({
        where: { id: conversationId },
        select: { activeTurnId: true, stopRequestedAt: true },
      });
      if (row?.activeTurnId !== turnId) return;
      if (row.stopRequestedAt) return controller.abort();
    } catch (error) {
      console.error("Agent stop check failed:", error);
    }
    if (!cancelled) timer = setTimeout(check, STOP_POLL_MS);
  };
  timer = setTimeout(check, STOP_POLL_MS);
  return {
    cancel: () => {
      cancelled = true;
      clearTimeout(timer);
    },
  };
};
