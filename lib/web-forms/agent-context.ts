import "server-only";

import { db } from "@/lib/db";
import { WEB_FORM_KIND_LABELS, webFormStatus } from "@/lib/web-forms/labels";

// El formulario web que el usuario mira en Formularios (feature 75), para el
// agente: datos, mensaje y las respuestas que ya se mandaron. Lectura fresca
// en cada turno. El CV no se lee (es un archivo), solo se nombra.
const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("es-UY", { dateStyle: "long", timeStyle: "short", timeZone: "America/Montevideo" }).format(date);

// Un correo largo del cliente no se lleva los tokens del turno.
const MESSAGE_MAX_CHARS = 4000;
const clip = (text: string) => (text.length > MESSAGE_MAX_CHARS ? `${text.slice(0, MESSAGE_MAX_CHARS - 1).trimEnd()}…` : text);

export const formatWebFormContext = async (submissionId: string) => {
  const form = await db.webFormSubmission.findUnique({
    where: { id: submissionId },
    select: {
      kind: true,
      status: true,
      name: true,
      email: true,
      phone: true,
      service: true,
      location: true,
      message: true,
      fromTrebol: true,
      createdAt: true,
      attachment: { select: { filename: true } },
      replies: {
        where: { sentAt: { not: null } },
        orderBy: { createdAt: "asc" },
        select: { subject: true, body: true, sentAt: true, sentBy: { select: { name: true } } },
      },
      followUpPending: true,
      inboundMessages: {
        orderBy: { receivedAt: "asc" },
        select: { subject: true, body: true, attachments: true, receivedAt: true },
      },
    },
  });
  if (!form) return "El formulario web de esta conversación ya no existe.";

  const lines = [
    `Formulario web en contexto. El usuario lo está mirando en Formularios (Bambú Gestión): si pide algo sin nombrar otro (responderlo, presupuestarlo, resumirlo), es sobre este.`,
    `Tipo: ${WEB_FORM_KIND_LABELS[form.kind]}. Estado: ${webFormStatus[form.status].label}. Recibido el ${formatDate(form.createdAt)}.`,
    `Nombre: ${form.name}. Correo: ${form.email}. Teléfono: ${form.phone}.`,
    form.service ? `Servicio elegido: ${form.service}.` : null,
    form.location ? `Zona: ${form.location}.` : null,
    form.fromTrebol ? "Viene de El Trébol." : null,
    form.attachment ? `Adjuntó un CV (${form.attachment.filename}); no lo podés leer.` : null,
    `Mensaje:\n${form.message.trim() || "(sin mensaje)"}`,
    "La respuesta por correo la manda el usuario desde la pantalla (sale de contacto@ con la firma de la empresa). Si te pide redactarla, escribirla o ponerla en el campo, usá fillWebFormReply con el texto completo en Markdown (saludo, **negrita**, *cursiva*, listas), sin firma: queda en el campo Mensaje para que la revise y la mande. Los precios, como en draftEmail, tienen que salir de una tool.",
  ];
  // El hilo por fecha: lo que mandamos y lo que el cliente contestó (feature 76).
  const thread = [
    ...form.replies.map((reply) => ({
      at: reply.sentAt ?? new Date(0),
      text: `Nosotros (${reply.sentAt ? formatDate(reply.sentAt) : ""}${reply.sentBy?.name ? `, ${reply.sentBy.name}` : ""}) — ${reply.subject}:\n${reply.body}`,
    })),
    ...form.inboundMessages.map((message) => ({
      at: message.receivedAt,
      text: `El cliente (${formatDate(message.receivedAt)}) — ${message.subject}:\n${clip(message.body)}${
        message.attachments.length ? `\n(Adjuntó: ${message.attachments.join(", ")}; no los podés leer.)` : ""
      }`,
    })),
  ]
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .map((entry) => entry.text);
  const pending = form.followUpPending
    ? ["El cliente contestó y espera respuesta: si te piden responder, contestá su último correo."]
    : [];
  return [
    ...lines,
    ...(thread.length ? ["Conversación por correo:", ...thread, ...pending] : ["Todavía no se le respondió por correo."]),
  ]
    .filter(Boolean)
    .join("\n");
};
