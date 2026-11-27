import "server-only";

import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";

// Seguimiento (feature 76): los formularios en los que el cliente contestó.
// Por responder = escribió después de nuestra última respuesta; Respondidos =
// ya se le contestó; Archivados aparte. Los chips reusan NEW/REPLIED/ARCHIVED.
type StatusFilter = "NEW" | "REPLIED" | "ARCHIVED" | "ALL";

const NOT_ARCHIVED = { status: { not: "ARCHIVED" } } as const satisfies Prisma.WebFormSubmissionWhereInput;

export const FOLLOW_UP_BASE = { lastInboundAt: { not: null } } as const satisfies Prisma.WebFormSubmissionWhereInput;

export const PENDING_FOLLOW_UP = {
  ...FOLLOW_UP_BASE,
  ...NOT_ARCHIVED,
  followUpPending: true,
} as const satisfies Prisma.WebFormSubmissionWhereInput;

export const followUpStatusWhere = (status: StatusFilter): Prisma.WebFormSubmissionWhereInput => {
  if (status === "NEW") return { ...NOT_ARCHIVED, followUpPending: true };
  if (status === "REPLIED") return { ...NOT_ARCHIVED, followUpPending: false };
  if (status === "ARCHIVED") return { status: "ARCHIVED" };
  return {};
};

export const countFollowUps = async (where: Prisma.WebFormSubmissionWhereInput) => {
  const scoped = { ...where, ...FOLLOW_UP_BASE };
  const [pending, replied, archived] = await Promise.all(
    (["NEW", "REPLIED", "ARCHIVED"] as const).map((status) =>
      db.webFormSubmission.count({ where: { AND: [scoped, followUpStatusWhere(status)] } })
    )
  );
  return { NEW: pending, REPLIED: replied, ARCHIVED: archived, ALL: pending + replied + archived };
};

export const countPendingFollowUps = () => db.webFormSubmission.count({ where: PENDING_FOLLOW_UP });
