import "server-only";

import type { Prisma, WebFormKind, WebFormStatus } from "@prisma/client";

import {
  countFollowUps,
  countPendingFollowUps,
  FOLLOW_UP_BASE,
  followUpStatusWhere,
} from "@/data/web-forms-follow-up";
import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/require-admin-session";

// Lecturas de los formularios web. Son del equipo: cualquier admin los ve.
const LIST_LIMIT = 200;
const SNIPPET_CHARS = 280;

// FOLLOW_UP es la pestaña Seguimiento (feature 76): de los dos tipos.
type ListFilters = { status: WebFormStatus | "ALL"; kind: WebFormKind | "ALL" | "FOLLOW_UP"; search: string };

const filterWhere = ({ kind, search }: ListFilters): Prisma.WebFormSubmissionWhereInput => ({
  ...(kind === "ALL" ? {} : kind === "FOLLOW_UP" ? FOLLOW_UP_BASE : { kind }),
  ...(search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
          { phone: { contains: search } },
          { message: { contains: search, mode: "insensitive" } },
        ],
      }
    : {}),
});

const listSelect = {
  id: true,
  kind: true,
  status: true,
  name: true,
  email: true,
  phone: true,
  service: true,
  location: true,
  message: true,
  fromTrebol: true,
  readAt: true,
  followUpPending: true,
  lastInboundAt: true,
  createdAt: true,
  attachment: { select: { filename: true } },
  _count: {
    select: { replies: { where: { sentAt: { not: null } } }, inboundMessages: { where: { readAt: null } } },
  },
} as const satisfies Prisma.WebFormSubmissionSelect;

const statusCounts = async (where: Prisma.WebFormSubmissionWhereInput) => {
  const grouped = await db.webFormSubmission.groupBy({ by: ["status"], where, _count: { _all: true } });
  const counts = { NEW: 0, REPLIED: 0, ARCHIVED: 0, ALL: 0 };
  for (const group of grouped) {
    counts[group.status] = group._count._all;
    counts.ALL += group._count._all;
  }
  return counts;
};

export const listWebForms = async (filters: ListFilters) => {
  await requireAdminSession();
  const where = filterWhere(filters);
  const followUp = filters.kind === "FOLLOW_UP";
  const statusWhere = followUp ? followUpStatusWhere(filters.status) : filters.status === "ALL" ? {} : { status: filters.status };
  const [rows, counts, newGrouped, pendingFollowUps] = await Promise.all([
    db.webFormSubmission.findMany({
      where: { AND: [where, statusWhere] },
      orderBy: followUp ? [{ lastInboundAt: "desc" }, { id: "desc" }] : [{ createdAt: "desc" }, { id: "desc" }],
      take: LIST_LIMIT,
      select: {
        ...listSelect,
        // El último correo del cliente, para la fila de Seguimiento.
        inboundMessages: followUp ? { orderBy: { receivedAt: "desc" }, take: 1, select: { body: true } } : false,
      },
    }),
    followUp ? countFollowUps(where) : statusCounts(where),
    // Los nuevos de cada pestaña, sin filtros; en Seguimiento, los por responder.
    db.webFormSubmission.groupBy({ by: ["kind"], where: { status: "NEW" }, _count: { _all: true } }),
    countPendingFollowUps(),
  ]);
  const newByKind = { CONTACT: 0, JOB_APPLICATION: 0, FOLLOW_UP: pendingFollowUps };
  for (const group of newGrouped) newByKind[group.kind] = group._count._all;
  return {
    counts,
    newByKind,
    rows: rows.map(({ _count, attachment, inboundMessages, ...row }) => ({
      ...row,
      cvFilename: attachment?.filename ?? null,
      replyCount: _count.replies,
      unreadInbound: _count.inboundMessages,
      lastInboundSnippet: inboundMessages?.[0]?.body.replace(/\s+/g, " ").slice(0, SNIPPET_CHARS) ?? null,
    })),
  };
};

export type WebFormListRow = Awaited<ReturnType<typeof listWebForms>>["rows"][number];

export const getWebForm = async (id: string) => {
  await requireAdminSession();
  return db.webFormSubmission.findUnique({
    where: { id },
    select: {
      ...listSelect,
      _count: undefined,
      handledAt: true,
      handledBy: { select: { name: true } },
      attachment: { select: { filename: true, mimeType: true, sizeBytes: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          subject: true,
          body: true,
          toAddress: true,
          savedToSent: true,
          sentAt: true,
          createdAt: true,
          sentBy: { select: { name: true } },
        },
      },
      inboundMessages: {
        orderBy: { receivedAt: "asc" },
        select: {
          id: true,
          fromAddress: true,
          fromName: true,
          subject: true,
          body: true,
          attachments: true,
          receivedAt: true,
          readAt: true,
        },
      },
    },
  });
};

export type WebFormDetail = NonNullable<Awaited<ReturnType<typeof getWebForm>>>;

// Para el número de la barra lateral: nuevos y seguimientos por responder.
export const countNewWebForms = async () => {
  await requireAdminSession();
  const [fresh, followUps] = await Promise.all([
    db.webFormSubmission.count({ where: { status: "NEW" } }),
    countPendingFollowUps(),
  ]);
  return fresh + followUps;
};
