import "server-only";

import { db } from "@/lib/db";
import { threadHeaders } from "@/lib/web-forms/follow-up-match";

// Para volver a contestar un formulario que ya tiene correos (feature 76): los
// encabezados que lo dejan en el mismo hilo del cliente y su último mensaje,
// que es el que se cita.
export const loadReplyThread = async (submissionId: string) => {
  const [replies, inbound] = await Promise.all([
    db.webFormReply.findMany({
      where: { submissionId, sentAt: { not: null }, messageId: { not: null } },
      select: { messageId: true, sentAt: true },
    }),
    db.webFormInboundMessage.findMany({
      where: { submissionId },
      orderBy: { receivedAt: "asc" },
      select: { messageId: true, fromName: true, body: true, receivedAt: true },
    }),
  ]);
  const messages = [
    ...replies.map((reply) => ({ id: reply.messageId ?? "", at: reply.sentAt ?? new Date(0) })),
    // Los guardados sin Message-ID (uid:...) no sirven de encabezado.
    ...inbound.filter((message) => message.messageId.startsWith("<")).map((message) => ({ id: message.messageId, at: message.receivedAt })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
  const lastInbound = inbound.at(-1) ?? null;
  return { headers: threadHeaders(messages.map((message) => message.id)), lastInbound };
};
