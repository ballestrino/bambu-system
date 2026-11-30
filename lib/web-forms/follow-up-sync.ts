import "server-only";

import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { resolveMailboxAccount } from "@/lib/mailbox/accounts";
import { fetchFollowUpMails, type InboundMail } from "@/lib/web-forms/follow-up-mail";
import {
  FOLLOW_UP_WINDOW_DAYS,
  isAutomaticMail,
  isFollowUpPending,
  matchFollowUp,
  normalizeMessageId,
  type SentReply,
} from "@/lib/web-forms/follow-up-match";

// Trae al hilo de cada formulario lo que los clientes contestaron a nuestras
// respuestas (feature 76). Se guarda una vez por Message-ID; el buzón no se
// toca. Un formulario con algo nuevo pasa a Seguimiento, Por responder, y si
// estaba archivado vuelve a Respondidos.
export type FollowUpSyncOutcome = { stored: number; checked: number } | { error: string };

const DAY_MS = 24 * 60 * 60 * 1000;

const storeMail = async (mail: InboundMail, submissionId: string) => {
  try {
    await db.webFormInboundMessage.create({
      data: {
        submissionId,
        messageId: mail.key,
        fromAddress: mail.fromAddress,
        fromName: mail.fromName,
        subject: mail.subject,
        body: mail.body,
        attachments: mail.attachments,
        receivedAt: mail.date,
      },
    });
    return true;
  } catch (error) {
    // Otra lectura en paralelo ya lo guardó.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return false;
    throw error;
  }
};

// Recalcula el estado del formulario con todo su hilo guardado.
const refreshSubmission = async (submissionId: string) => {
  const [form, lastInbound, lastSent] = await Promise.all([
    db.webFormSubmission.findUnique({ where: { id: submissionId }, select: { status: true, followUpPending: true } }),
    db.webFormInboundMessage.findFirst({ where: { submissionId }, orderBy: { receivedAt: "desc" }, select: { receivedAt: true } }),
    db.webFormReply.findFirst({
      where: { submissionId, sentAt: { not: null } },
      orderBy: { sentAt: "desc" },
      select: { sentAt: true },
    }),
  ]);
  if (!form || !lastInbound) return;
  const pending = form.followUpPending || isFollowUpPending(lastInbound.receivedAt, lastSent?.sentAt ?? null);
  await db.webFormSubmission.update({
    where: { id: submissionId },
    data: {
      lastInboundAt: lastInbound.receivedAt,
      followUpPending: pending,
      ...(pending && form.status === "ARCHIVED" ? { status: "REPLIED" } : {}),
    },
  });
};

// Lo que ya está en la base: nuestras respuestas de la ventana, sus hilos y
// los correos del cliente ya guardados. Null si no hay a quién seguir.
export const loadFollowUpState = async (now: Date) => {
  const windowStart = new Date(now.getTime() - FOLLOW_UP_WINDOW_DAYS * DAY_MS);
  const replies = await db.webFormReply.findMany({
    where: { sentAt: { gte: windowStart } },
    select: { submissionId: true, toAddress: true, sentAt: true, messageId: true },
  });
  const sent: SentReply[] = replies.flatMap((reply) =>
    reply.sentAt ? [{ submissionId: reply.submissionId, email: reply.toAddress.toLowerCase(), sentAt: reply.sentAt }] : []
  );
  if (sent.length === 0) return null;
  const since = new Date(Math.min(...sent.map((reply) => reply.sentAt.getTime())) - DAY_MS);
  const inbound = await db.webFormInboundMessage.findMany({
    where: { receivedAt: { gte: since } },
    select: { messageId: true, submissionId: true },
  });
  const threads = new Map<string, string>();
  for (const reply of replies) if (reply.messageId) threads.set(normalizeMessageId(reply.messageId), reply.submissionId);
  for (const message of inbound) threads.set(message.messageId, message.submissionId);
  return { since, sent, threads, knownKeys: new Set(inbound.map((message) => message.messageId)) };
};

type FollowUpState = NonNullable<Awaited<ReturnType<typeof loadFollowUpState>>>;

// Guarda los correos que son respuestas de clientes. Del más viejo al más
// nuevo: una respuesta a otra respuesta del cliente encuentra su hilo aunque
// las dos lleguen en la misma lectura. Exportada para la prueba local.
export const storeFollowUpMails = async (mails: InboundMail[], state: FollowUpState, ownAddress: string) => {
  const touched = new Set<string>();
  let stored = 0;
  for (const mail of [...mails].sort((a, b) => a.date.getTime() - b.date.getTime())) {
    if (state.knownKeys.has(mail.key) || isAutomaticMail({ ...mail, ownAddress })) continue;
    const submissionId = matchFollowUp(mail, state.threads, state.sent);
    if (!submissionId) continue;
    state.threads.set(mail.key, submissionId);
    if (await storeMail(mail, submissionId)) {
      stored += 1;
      touched.add(submissionId);
    }
  }
  for (const submissionId of touched) await refreshSubmission(submissionId);
  return stored;
};

export const syncFollowUps = async (now = new Date()): Promise<FollowUpSyncOutcome> => {
  const resolved = resolveMailboxAccount("contacto");
  if (!resolved.ok) return { error: `Falta configurar el correo: ${resolved.missing.join(", ")}` };
  const state = await loadFollowUpState(now);
  if (!state) return { stored: 0, checked: 0 };
  const mails = await fetchFollowUpMails(resolved.account, {
    since: state.since,
    addresses: new Set(state.sent.map((reply) => reply.email)),
    threadIds: new Set(state.threads.keys()),
    knownKeys: state.knownKeys,
  });
  const stored = await storeFollowUpMails(mails, state, resolved.account.address);
  return { stored, checked: mails.length };
};
