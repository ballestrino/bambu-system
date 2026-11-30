// Seguimiento (feature 76): a qué formulario pertenece un correo que llega a
// contacto@. Puro: lo usan la lectura del buzón (follow-up-sync.ts) y el check.

// Se leen correos de hasta 120 días después de nuestra última respuesta.
export const FOLLOW_UP_WINDOW_DAYS = 120;

// Los Message-ID de un encabezado ("<a@x> <b@y>"), en minúscula para comparar.
export const parseMessageIds = (value: string | string[] | null | undefined): string[] => {
  const text = Array.isArray(value) ? value.join(" ") : value ?? "";
  return (text.match(/<[^<>\s]+>/g) ?? []).map((id) => id.toLowerCase());
};

export const normalizeMessageId = (value: string) => parseMessageIds(value)[0] ?? value.trim().toLowerCase();

export type FollowUpCandidate = {
  fromAddress: string;
  date: Date;
  inReplyTo: string[];
  references: string[];
};

// Lo que ya mandamos (y lo que el cliente ya contestó): Message-ID → formulario.
export type ThreadIndex = Map<string, string>;

// Nuestras respuestas, para el cliente que escribe sin responder el hilo.
export type SentReply = { submissionId: string; email: string; sentAt: Date };

// Margen por relojes desfasados entre Hostinger y el cliente.
const CLOCK_SKEW_MS = 5 * 60 * 1000;

// Primero por encabezados (In-Reply-To y después References, del más nuevo al
// más viejo). Si no hay, el remitente: el formulario de ese correo al que le
// respondimos por última vez antes de que escribiera, dentro de la ventana.
export const matchFollowUp = (
  candidate: FollowUpCandidate,
  threads: ThreadIndex,
  sent: SentReply[]
): string | null => {
  for (const id of [...candidate.inReplyTo, ...[...candidate.references].reverse()]) {
    const match = threads.get(id);
    if (match) return match;
  }
  const from = candidate.fromAddress.toLowerCase();
  const windowMs = FOLLOW_UP_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const time = candidate.date.getTime();
  const previous = sent
    .filter((reply) => {
      const sentAt = reply.sentAt.getTime();
      return reply.email.toLowerCase() === from && sentAt <= time + CLOCK_SKEW_MS && time - sentAt <= windowMs;
    })
    .sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
  return previous[0]?.submissionId ?? null;
};

// Respuestas automáticas, rebotes y correos propios no son del cliente.
export const isAutomaticMail = (input: {
  fromAddress: string;
  ownAddress: string;
  autoSubmitted?: string | null;
  autoReplyHeader?: boolean;
}) => {
  const from = input.fromAddress.toLowerCase();
  if (!from || from === input.ownAddress.toLowerCase()) return true;
  if (/^(mailer-daemon|postmaster|no-?reply)@/.test(from)) return true;
  const auto = input.autoSubmitted?.trim().toLowerCase();
  if (auto && auto !== "no") return true;
  return Boolean(input.autoReplyHeader);
};

// Está pendiente si el cliente escribió después de nuestra última respuesta.
export const isFollowUpPending = (lastInboundAt: Date, lastSentAt: Date | null) =>
  !lastSentAt || lastInboundAt.getTime() > lastSentAt.getTime();

// El asunto para volver a contestar: "Re: " una sola vez.
export const followUpSubject = (subject: string) => {
  const base = subject.replace(/^(\s*(re|rv|fw|fwd)\s*:\s*)+/i, "").trim();
  return `Re: ${base || "Bambú Servicios Integrales"}`.slice(0, 200);
};

// Los encabezados de hilo para una respuesta nueva: el último correo en
// In-Reply-To y los anteriores en References (los últimos 10).
export const threadHeaders = (messageIds: string[]) => {
  const ids = [...new Set(messageIds.filter(Boolean))];
  if (ids.length === 0) return null;
  return { inReplyTo: ids[ids.length - 1], references: ids.slice(-10) };
};
