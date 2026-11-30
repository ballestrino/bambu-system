import "server-only";

import { isTurnRunning } from "@/lib/agent/active-turn";
import { fromDbAgentMode } from "@/lib/agent/conversation-mode";
import { BILLING_CONTEXT_KIND, conversationListLimit } from "@/lib/agent/conversation-scope";
import { rowToAgentMessage } from "@/lib/agent/messages";
import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/require-admin-session";

// El presupuesto va con nombre y slug: la página lista conversaciones de
// todos y linkea a cada uno.
const conversationSelect = {
  id: true,
  title: true,
  mode: true,
  budgetId: true,
  budget: { select: { id: true, name: true, slug: true } },
  contextKind: true,
  lastMessageAt: true,
  pinnedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

type ConversationRow = {
  id: string;
  title: string;
  mode: Parameters<typeof fromDbAgentMode>[0];
  budgetId: string | null;
  budget: { id: string; name: string; slug: string } | null;
  contextKind: string | null;
  lastMessageAt: Date | null;
  pinnedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

const serializeConversation = (row: ConversationRow) => ({
  ...row,
  mode: fromDbAgentMode(row.mode),
  lastMessageAt: row.lastMessageAt?.toISOString() ?? null,
  pinnedAt: row.pinnedAt?.toISOString() ?? null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

export type AgentConversationDto = ReturnType<typeof serializeConversation>;

// Las de Facturación quedan fuera de las "sin presupuesto": tienen su propio
// historial. contextKind null no cuenta como distinto en SQL, por eso el OR.
const scopeFilter = ({ budgetId, contextKind, all }: { budgetId?: string | null; contextKind?: string; all?: boolean }) => {
  if (all) return {};
  if (contextKind) return { contextKind };
  if (budgetId) return { budgetId };
  return { budgetId: null, OR: [{ contextKind: null }, { contextKind: { not: BILLING_CONTEXT_KIND } }] };
};

// Las conversaciones son de cada usuario: las del presupuesto abierto, las que
// no tienen presupuesto (la pantalla de crear), las de Facturación o, con all,
// todas (la página). Las fijadas van primero: así entran en el tope aunque
// sean viejas.
export const getAgentConversations = async ({
  budgetId,
  contextKind,
  all,
  query,
}: {
  budgetId?: string | null;
  contextKind?: string;
  all?: boolean;
  query?: string;
}) => {
  const session = await requireAdminSession();
  const rows = await db.agentConversation.findMany({
    where: {
      userId: session.user.id,
      ...scopeFilter({ budgetId, contextKind, all }),
      title: query ? { contains: query, mode: "insensitive" } : undefined,
    },
    orderBy: [{ pinnedAt: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }],
    take: conversationListLimit(all),
    select: conversationSelect,
  });
  return rows.map(serializeConversation);
};

// La conversación completa para reabrirla: todos sus mensajes con sus partes
// y si hay un turno corriendo.
export const getAgentConversation = async (conversationId: string) => {
  const session = await requireAdminSession();
  const row = await db.agentConversation.findFirst({
    where: { id: conversationId, userId: session.user.id },
    select: { ...conversationSelect, activeTurnStartedAt: true },
  });
  if (!row) return null;
  const { activeTurnStartedAt, ...conversation } = row;

  const messages = await db.agentMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    select: { id: true, role: true, parts: true, metadata: true },
  });
  return {
    conversation: serializeConversation(conversation),
    messages: messages.map(rowToAgentMessage),
    // Un turno que sigue en el servidor (el navegador se desconectó o se
    // abrió la conversación en otra pantalla): su respuesta todavía no está.
    turnRunning: isTurnRunning(activeTurnStartedAt),
  };
};
