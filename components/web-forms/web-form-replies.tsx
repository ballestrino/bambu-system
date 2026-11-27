"use client";

import { AlertTriangle, Paperclip, Reply, Send } from "lucide-react";

import { opsSurface } from "@/components/ops/shared/ops-theme";
import { formatWebFormDateTime } from "@/components/web-forms/web-form-dates";
import { cn } from "@/lib/utils";

type SentReply = {
  id: string;
  subject: string;
  body: string;
  toAddress: string;
  savedToSent: boolean;
  sentAt: Date | null;
  createdAt: Date;
  sentBy: { name: string | null } | null;
};

type InboundMessage = {
  id: string;
  fromAddress: string;
  fromName: string | null;
  subject: string;
  body: string;
  attachments: string[];
  receivedAt: Date;
};

type Entry = { kind: "sent"; at: Date; item: SentReply } | { kind: "inbound"; at: Date; item: InboundMessage };

function SentEntry({ reply }: { reply: SentReply }) {
  return (
    <li className={cn(opsSurface.panelSoft, "space-y-2 p-3")}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ops-text-muted">
        {reply.sentAt ? (
          <Send className="size-3.5 text-ops-bamboo" aria-hidden />
        ) : (
          <AlertTriangle className="size-3.5 text-amber-600" aria-hidden />
        )}
        <span className="font-medium text-ops-text">{reply.sentBy?.name ?? "Alguien del equipo"}</span>
        <span>a {reply.toAddress}</span>
        <span>· {formatWebFormDateTime(reply.sentAt ?? reply.createdAt)}</span>
      </div>
      <p className="text-sm font-medium text-ops-text">{reply.subject}</p>
      <p className="whitespace-pre-wrap break-words text-sm text-ops-text-muted">{reply.body}</p>
      {!reply.sentAt && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          No se confirmó el envío. Revisá Enviados en contacto@ antes de volver a mandarla.
        </p>
      )}
      {reply.sentAt && !reply.savedToSent && <p className="text-xs text-ops-text-muted">Salió, pero no quedó copia en Enviados.</p>}
    </li>
  );
}

// El correo del cliente, corrido a la derecha y con el borde de bambú para
// distinguirlo de lo que mandamos.
function InboundEntry({ message }: { message: InboundMessage }) {
  return (
    <li className="ml-4 space-y-2 rounded-xl border border-ops-bamboo/40 bg-ops-bamboo-soft/50 p-3 sm:ml-8">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ops-text-muted">
        <Reply className="size-3.5 text-ops-bamboo-strong" aria-hidden />
        <span className="font-medium text-ops-text">{message.fromName ?? message.fromAddress}</span>
        <span>contestó</span>
        <span>· {formatWebFormDateTime(message.receivedAt)}</span>
      </div>
      <p className="text-sm font-medium text-ops-text">{message.subject}</p>
      <p className="whitespace-pre-wrap break-words text-sm text-ops-text">{message.body}</p>
      {message.attachments.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ops-text-muted">
          <Paperclip className="size-3" aria-hidden />
          {message.attachments.join(", ")} · están en el correo de contacto@
        </p>
      )}
    </li>
  );
}

// El hilo por correo del formulario: lo que mandamos desde la app y lo que el
// cliente contestó (feature 76), por fecha. Una respuesta sin sentAt se estaba
// mandando y no se sabe si salió; se avisa para revisar Enviados.
export function WebFormReplies({ replies, inbound }: { replies: SentReply[]; inbound: InboundMessage[] }) {
  const entries: Entry[] = [
    ...replies.map((item) => ({ kind: "sent" as const, at: new Date(item.sentAt ?? item.createdAt), item })),
    ...inbound.map((item) => ({ kind: "inbound" as const, at: new Date(item.receivedAt), item })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
  if (entries.length === 0) return null;
  return (
    <section className={cn(opsSurface.panel, "space-y-3 p-4 md:p-5")} aria-label="Conversación por correo">
      <h3 className="text-sm font-semibold text-ops-text">{inbound.length ? "Conversación" : "Respuestas"}</h3>
      <ol className="space-y-3">
        {entries.map((entry) =>
          entry.kind === "sent" ? (
            <SentEntry key={entry.item.id} reply={entry.item} />
          ) : (
            <InboundEntry key={entry.item.id} message={entry.item} />
          )
        )}
      </ol>
    </section>
  );
}
