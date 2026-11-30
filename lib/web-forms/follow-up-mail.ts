import "server-only";

import { ImapFlow, type FetchMessageObject } from "imapflow";
import { simpleParser } from "mailparser";

import type { MailboxAccount } from "@/lib/mailbox/accounts";
import { splitQuotedReply } from "@/lib/mailbox/text";
import { findFolderPath, WEB_FORM_MAIL_FOLDERS } from "@/lib/web-forms/mail-sorting";
import { normalizeMessageId, parseMessageIds } from "@/lib/web-forms/follow-up-match";

// Lee de contacto@ los correos que pueden ser respuestas de clientes
// (feature 76). Solo lectura: EXAMINE y BODY.PEEK, nada queda leído ni se
// mueve. Mira la Bandeja de entrada y las dos carpetas de la web, por si
// alguien ya movió la respuesta desde el webmail.
const TIMEOUT_MS = 15_000;
const MAX_UIDS_PER_FOLDER = 1500;
const SOURCE_BYTES = 512 * 1024;
const BODY_MAX_CHARS = 20_000;

export type InboundMail = {
  key: string;
  fromAddress: string;
  fromName: string | null;
  subject: string;
  date: Date;
  inReplyTo: string[];
  references: string[];
  body: string;
  attachments: string[];
  autoSubmitted: string | null;
  autoReplyHeader: boolean;
};

export type MailFilter = {
  since: Date;
  // Remitentes a los que les respondimos y Message-ID de nuestros hilos.
  addresses: Set<string>;
  threadIds: Set<string>;
  // Message-ID ya guardados: no se vuelven a bajar.
  knownKeys: Set<string>;
};

const toDate = (value: Date | string | undefined) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const mailKey = (message: FetchMessageObject, folder: string, uidValidity: bigint | undefined) =>
  message.envelope?.messageId
    ? normalizeMessageId(message.envelope.messageId)
    : `uid:${folder}:${uidValidity ?? 0}:${message.uid}`.slice(0, 255);

const headerText = (value: unknown) => (typeof value === "string" ? value : null);

const clip = (text: string) => (text.length > BODY_MAX_CHARS ? `${text.slice(0, BODY_MAX_CHARS - 1).trimEnd()}…` : text);

// Exportada para la prueba local (scripts/smoke-web-forms-follow-up.ts).
export const parseMail = async (key: string, message: FetchMessageObject): Promise<InboundMail | null> => {
  const from = message.envelope?.from?.[0];
  const date = toDate(message.envelope?.date) ?? toDate(message.internalDate);
  if (!from?.address || !date) return null;
  const parsed = message.source ? await simpleParser(message.source, { skipImageLinks: true }).catch(() => null) : null;
  const raw = parsed?.text ?? "";
  const { body, quoted } = splitQuotedReply(raw);
  return {
    key,
    fromAddress: from.address.toLowerCase(),
    fromName: from.name?.trim().slice(0, 200) || null,
    subject: (parsed?.subject ?? message.envelope?.subject ?? "").trim().slice(0, 300) || "(Sin asunto)",
    date,
    inReplyTo: parseMessageIds(parsed?.inReplyTo ?? message.envelope?.inReplyTo),
    references: parseMessageIds(parsed?.references),
    body: clip(body || quoted || "(Correo sin texto)"),
    attachments: (parsed?.attachments ?? []).map((item) => (item.filename || item.contentType).slice(0, 200)).slice(0, 20),
    autoSubmitted: headerText(parsed?.headers.get("auto-submitted")),
    autoReplyHeader: Boolean(parsed?.headers.has("x-autoreply") || parsed?.headers.has("x-autorespond")),
  };
};

const readFolder = async (client: ImapFlow, path: string, filter: MailFilter, ownAddress: string) => {
  const lock = await client.getMailboxLock(path, { readOnly: true });
  try {
    const found = ((await client.search({ since: filter.since }, { uid: true })) || []).sort((a, b) => a - b);
    const uids = found.slice(-MAX_UIDS_PER_FOLDER);
    if (uids.length === 0) return [];
    const uidValidity = client.mailbox ? client.mailbox.uidValidity : undefined;
    const envelopes = await client.fetchAll(uids, { uid: true, envelope: true, internalDate: true }, { uid: true });
    const picked = new Map<number, string>();
    for (const message of envelopes) {
      const from = message.envelope?.from?.[0]?.address?.toLowerCase();
      if (!from || from === ownAddress) continue;
      const key = mailKey(message, path, uidValidity);
      if (filter.knownKeys.has(key)) continue;
      const repliesToUs = parseMessageIds(message.envelope?.inReplyTo).some((id) => filter.threadIds.has(id));
      if (repliesToUs || filter.addresses.has(from)) picked.set(message.uid, key);
    }
    if (picked.size === 0) return [];
    const messages = await client.fetchAll(
      [...picked.keys()],
      { uid: true, envelope: true, internalDate: true, source: { maxLength: SOURCE_BYTES } },
      { uid: true }
    );
    const mails = await Promise.all(messages.map((message) => parseMail(picked.get(message.uid) ?? "", message)));
    return mails.filter((mail): mail is InboundMail => Boolean(mail?.key));
  } finally {
    lock.release();
  }
};

export const fetchFollowUpMails = async (account: MailboxAccount, filter: MailFilter) => {
  const client = new ImapFlow({
    ...account.imap,
    auth: account.auth,
    logger: false,
    emitLogs: false,
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: 30_000,
  });
  await client.connect();
  try {
    const boxes = await client.list();
    const folders = [
      "INBOX",
      ...Object.values(WEB_FORM_MAIL_FOLDERS).flatMap((name) => {
        const path = findFolderPath(boxes, name);
        return path ? [path] : [];
      }),
    ];
    const mails: InboundMail[] = [];
    for (const path of folders) mails.push(...(await readFolder(client, path, filter, account.address)));
    // El mismo correo en dos carpetas cuenta una vez.
    return [...new Map(mails.map((mail) => [mail.key, mail])).values()];
  } finally {
    await client.logout().catch(() => client.close());
  }
};
