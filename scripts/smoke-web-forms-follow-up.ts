import assert from "node:assert/strict";

import type { FetchMessageObject } from "imapflow";
import MailComposer from "nodemailer/lib/mail-composer";

import { db } from "@/lib/db";
import { parseMail } from "@/lib/web-forms/follow-up-mail";
import { loadFollowUpState, storeFollowUpMails } from "@/lib/web-forms/follow-up-sync";

// Seguimiento (feature 76) en un Postgres local descartable, sin buzón: arma
// correos de clientes con MailComposer (los mismos encabezados que llegan de
// Gmail), los pasa por el parser y el guardado reales, y revisa la base.
// Se niega a correr contra otra base. Después de smoke-web-forms-seed.ts:
// pnpm exec tsx --require ./scripts/server-only-stub.cjs scripts/smoke-web-forms-follow-up.ts
const OWN = "contacto@bambu-servicios.com";
const DAY = 24 * 60 * 60 * 1000;

const raw = (mail: ConstructorParameters<typeof MailComposer>[0]) => new MailComposer(mail).compile().build();

const fetched = async (uid: number, mail: ConstructorParameters<typeof MailComposer>[0] & { date: Date }) =>
  ({
    uid,
    seq: uid,
    envelope: {
      messageId: mail.messageId,
      inReplyTo: mail.inReplyTo,
      subject: mail.subject,
      date: mail.date,
      from: [{ address: (mail.from as { address: string }).address, name: (mail.from as { name: string }).name }],
    },
    source: await raw(mail),
  }) as unknown as FetchMessageObject;

const createForm = (name: string, email: string, status: "REPLIED" | "ARCHIVED", messageId: string, sentAt: Date) =>
  db.webFormSubmission.create({
    data: {
      externalId: `smoke-follow-${email.split("@")[0]}-${Date.now()}`,
      kind: "CONTACT",
      status,
      name,
      email,
      phone: "099 123 456",
      service: "Limpieza Doméstica",
      location: "Pocitos",
      message: "Necesito limpieza semanal de un apartamento de 2 dormitorios.",
      readAt: new Date(sentAt.getTime() - DAY),
      createdAt: new Date(sentAt.getTime() - DAY),
      replies: {
        create: {
          requestId: `smoke-${messageId.slice(1, 20)}`,
          fromAddress: OWN,
          toAddress: email,
          subject: "Petición de servicio de limpieza doméstica - Bambú Servicios Integrales",
          body: `Hola ${name.split(" ")[0]}, la limpieza semanal sale $ 1.800 por visita.`,
          messageId,
          savedToSent: true,
          sentAt,
        },
      },
    },
    select: { id: true },
  });

const main = async () => {
  if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? "")) throw new Error("Solo corre contra un Postgres local");
  const now = new Date();
  const lucia = await createForm("Lucía Seguimiento", "lucia.seguimiento@ejemplo.test", "REPLIED", "<smoke-ours-1@bambu-servicios.com>", new Date(now.getTime() - 2 * DAY));
  const martin = await createForm("Martín Archivado", "martin.archivado@ejemplo.test", "ARCHIVED", "<smoke-ours-2@bambu-servicios.com>", new Date(now.getTime() - 3 * DAY));

  const mails = await Promise.all([
    // Responde el hilo desde Gmail: cita debajo y un adjunto.
    fetched(1, {
      from: { name: "Lucía Seguimiento", address: "lucia.seguimiento@ejemplo.test" },
      to: OWN,
      subject: "Re: Petición de servicio de limpieza doméstica - Bambú Servicios Integrales",
      messageId: "<smoke-client-1@ejemplo.test>",
      inReplyTo: "<smoke-ours-1@bambu-servicios.com>",
      references: ["<smoke-ours-1@bambu-servicios.com>"],
      text: "¡Gracias! ¿Pueden venir los martes de mañana?\n\nEl mié, 25 nov 2026 a las 10:00, Bambú <contacto@bambu-servicios.com> escribió:\n> Hola Lucía, la limpieza semanal sale $ 1.800 por visita.",
      attachments: [{ filename: "plano.pdf", content: Buffer.from("%PDF-1.4 smoke") }],
      date: new Date(now.getTime() - DAY),
    }),
    // Escribe un correo nuevo, sin encabezados de hilo: entra por el remitente.
    fetched(2, {
      from: { name: "Martín", address: "martin.archivado@ejemplo.test" },
      to: OWN,
      subject: "Consulta",
      messageId: "<smoke-client-2@ejemplo.test>",
      text: "Hola, al final sí quiero el servicio. ¿Cuándo empiezan?",
      date: new Date(now.getTime() - 2 * 60 * 60 * 1000),
    }),
    // Respuesta automática: no entra.
    fetched(3, {
      from: { name: "Lucía Seguimiento", address: "lucia.seguimiento@ejemplo.test" },
      to: OWN,
      subject: "Fuera de la oficina",
      messageId: "<smoke-auto@ejemplo.test>",
      inReplyTo: "<smoke-ours-1@bambu-servicios.com>",
      headers: { "Auto-Submitted": "auto-replied" },
      text: "Estoy de vacaciones.",
      date: new Date(now.getTime() - DAY + 60_000),
    }),
    // Alguien a quien no le respondimos: no entra.
    fetched(4, {
      from: { name: "Otra persona", address: "otra@ejemplo.test" },
      to: OWN,
      subject: "Hola",
      messageId: "<smoke-other@ejemplo.test>",
      text: "Consulta suelta.",
      date: now,
    }),
  ].map(async (message) => parseMail(normalize(await message), await message)));

  const parsed = mails.filter((mail): mail is NonNullable<typeof mail> => Boolean(mail));
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].body, "¡Gracias! ¿Pueden venir los martes de mañana?");
  assert.deepEqual(parsed[0].inReplyTo, ["<smoke-ours-1@bambu-servicios.com>"]);
  assert.deepEqual(parsed[0].attachments, ["plano.pdf"]);
  assert.equal(parsed[2].autoSubmitted, "auto-replied");

  const state = await loadFollowUpState(now);
  assert.ok(state);
  assert.equal(await storeFollowUpMails(parsed, state, OWN), 2);
  // Repetir la lectura no duplica.
  const again = await loadFollowUpState(now);
  assert.ok(again);
  assert.equal(await storeFollowUpMails(parsed, again, OWN), 0);

  const forms = await db.webFormSubmission.findMany({
    where: { id: { in: [lucia.id, martin.id] } },
    select: { name: true, status: true, followUpPending: true, lastInboundAt: true, _count: { select: { inboundMessages: true } } },
    orderBy: { name: "asc" },
  });
  for (const form of forms) {
    assert.equal(form.followUpPending, true);
    assert.equal(form.status, "REPLIED");
    assert.equal(form._count.inboundMessages, 1);
  }
  console.log("smoke follow-up OK", forms.map((form) => `${form.name}: ${form.status}, por responder`).join(" · "));
};

const normalize = (message: FetchMessageObject) => message.envelope?.messageId?.toLowerCase() ?? `uid:${message.uid}`;

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
