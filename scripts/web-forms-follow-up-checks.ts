import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  followUpSubject,
  isAutomaticMail,
  isFollowUpPending,
  matchFollowUp,
  normalizeMessageId,
  parseMessageIds,
  threadHeaders,
} from "../lib/web-forms/follow-up-match";
import { buildReplyText } from "../lib/web-forms/reply-text";
import { listWebFormsSchema, setWebFormFollowUpSchema } from "../schemas/web-forms";

// Seguimiento (feature 76): a qué formulario va la respuesta de un cliente,
// cuándo queda pendiente y el hilo al volver a contestar. Lo importa
// check-web-forms.ts.

// --- Message-ID: varios en un encabezado, en minúscula.
assert.deepEqual(parseMessageIds("<A@x.com> <b@Y.com>"), ["<a@x.com>", "<b@y.com>"]);
assert.deepEqual(parseMessageIds(["<a@x>", "<b@y>"]), ["<a@x>", "<b@y>"]);
assert.deepEqual(parseMessageIds(undefined), []);
assert.equal(normalizeMessageId(" <ABC@bambu-servicios.com> "), "<abc@bambu-servicios.com>");

const sentAt = new Date("2026-11-20T12:00:00Z");
const threads = new Map([
  ["<ours-1@bambu-servicios.com>", "form-a"],
  ["<client-1@gmail.com>", "form-b"],
]);
const sent = [
  { submissionId: "form-a", email: "ana@gmail.com", sentAt },
  { submissionId: "form-c", email: "ana@gmail.com", sentAt: new Date("2026-11-25T12:00:00Z") },
];
const base = { fromAddress: "otra@gmail.com", date: new Date("2026-11-26T09:00:00Z"), inReplyTo: [], references: [] };

// --- Por encabezados: In-Reply-To primero, después References (el más nuevo).
assert.equal(matchFollowUp({ ...base, inReplyTo: ["<ours-1@bambu-servicios.com>"] }, threads, sent), "form-a");
assert.equal(matchFollowUp({ ...base, references: ["<ours-1@bambu-servicios.com>", "<client-1@gmail.com>"] }, threads, sent), "form-b");
// Desde otra dirección, igual entra por el hilo.
assert.equal(matchFollowUp({ ...base, fromAddress: "x@y.com", inReplyTo: ["<client-1@gmail.com>"] }, threads, sent), "form-b");

// --- Sin encabezados: el último formulario de ese correo respondido antes.
assert.equal(matchFollowUp({ ...base, fromAddress: "ANA@gmail.com" }, threads, sent), "form-c");
assert.equal(matchFollowUp({ ...base, fromAddress: "ana@gmail.com", date: new Date("2026-11-22T00:00:00Z") }, threads, sent), "form-a");
// Antes de nuestra respuesta (era el formulario original) o pasada la ventana: no.
assert.equal(matchFollowUp({ ...base, fromAddress: "ana@gmail.com", date: new Date("2026-11-19T00:00:00Z") }, threads, sent), null);
assert.equal(matchFollowUp({ ...base, fromAddress: "ana@gmail.com", date: new Date("2027-06-01T00:00:00Z") }, threads, sent), null);
assert.equal(matchFollowUp(base, threads, sent), null);

// --- Automáticos y propios no entran.
const own = "contacto@bambu-servicios.com";
assert.equal(isAutomaticMail({ fromAddress: "ana@gmail.com", ownAddress: own }), false);
assert.equal(isAutomaticMail({ fromAddress: "ana@gmail.com", ownAddress: own, autoSubmitted: "no" }), false);
assert.equal(isAutomaticMail({ fromAddress: "ana@gmail.com", ownAddress: own, autoSubmitted: "auto-replied" }), true);
assert.equal(isAutomaticMail({ fromAddress: "ana@gmail.com", ownAddress: own, autoReplyHeader: true }), true);
assert.equal(isAutomaticMail({ fromAddress: "MAILER-DAEMON@mx.hostinger.com", ownAddress: own }), true);
assert.equal(isAutomaticMail({ fromAddress: "Contacto@bambu-servicios.com", ownAddress: own }), true);

// --- Pendiente si escribió después de nuestra última respuesta.
assert.equal(isFollowUpPending(new Date("2026-11-26"), new Date("2026-11-25")), true);
assert.equal(isFollowUpPending(new Date("2026-11-24"), new Date("2026-11-25")), false);
assert.equal(isFollowUpPending(new Date("2026-11-24"), null), true);

// --- Volver a contestar: "Re: " una vez y los encabezados del hilo.
assert.equal(followUpSubject("Re: RE: Petición de servicio"), "Re: Petición de servicio");
assert.equal(followUpSubject("Fwd: Hola"), "Re: Hola");
assert.equal(followUpSubject("  "), "Re: Bambú Servicios Integrales");
assert.equal(threadHeaders([]), null);
assert.deepEqual(threadHeaders(["<a>", "<b>", "<a>"]), { inReplyTo: "<b>", references: ["<a>", "<b>"] });
assert.equal(threadHeaders(Array.from({ length: 15 }, (_, index) => `<m${index}>`))?.references.length, 10);

// --- La cita de un correo del cliente no dice "en el formulario de la web".
const quotedMail = buildReplyText("Hola", { name: "Ana", sentAt: new Date("2026-11-26T12:00:00Z"), message: "¿Martes?", fromEmail: true });
assert.match(quotedMail, /Ana escribió:\n> ¿Martes\?/);
assert.match(buildReplyText("Hola", { name: "Ana", sentAt: new Date(), message: "x" }), /escribió en el formulario de la web:/);

// --- Esquemas: la pestaña Seguimiento y el cambio de seguimiento.
assert.equal(listWebFormsSchema.parse({ kind: "FOLLOW_UP" }).kind, "FOLLOW_UP");
assert.ok(setWebFormFollowUpSchema.safeParse({ id: "cmwxo9eze00000hd09zzlc2ig", pending: false }).success);
assert.ok(!setWebFormFollowUpSchema.safeParse({ id: "x", pending: false }).success);

// --- Referencias: el buzón se lee en solo lectura y el envío sigue el hilo.
const mailReader = readFileSync("lib/web-forms/follow-up-mail.ts", "utf8");
assert.ok(mailReader.includes("readOnly: true"));
assert.ok(!/messageMove|messageFlagsAdd|messageDelete/.test(mailReader));
assert.ok(readFileSync("lib/web-forms/send-reply.ts", "utf8").includes("followUpPending: false"));
assert.ok(readFileSync("lib/mailbox/smtp-send.ts", "utf8").includes("inReplyTo: mail.inReplyTo"));
