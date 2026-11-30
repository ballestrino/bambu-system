"use server";

import { z } from "zod";

import { requestTurnStop } from "@/lib/agent/active-turn";
import { AdminAuthorizationError, requireAdminSession } from "@/lib/require-admin-session";
import { agentClientIdSchema } from "@/schemas/agent";

// El Stop del chat. El turno corre en el servidor aunque el navegador se
// desconecte, así que cortar la conexión no alcanza: la ruta mira esta marca.
// turnId: el mensaje del usuario que se está respondiendo; sin él, el turno
// que esté corriendo. requested false = no corre (o todavía no arrancó).
const stopSchema = z.object({ conversationId: agentClientIdSchema, turnId: agentClientIdSchema.optional() });

export const stopAgentTurn = async (values: unknown) => {
  try {
    const session = await requireAdminSession();
    const parsed = stopSchema.safeParse(values);
    if (!parsed.success) return { error: "Conversación inválida" };
    const { conversationId, turnId } = parsed.data;
    const requested = await requestTurnStop(conversationId, session.user.id, turnId);
    return { success: requested ? "Deteniendo la respuesta" : "No estaba respondiendo", requested };
  } catch (error) {
    console.error("Error stopping agent turn:", error);
    return {
      error: error instanceof AdminAuthorizationError ? error.message : "No se pudo detener la respuesta",
    };
  }
};
