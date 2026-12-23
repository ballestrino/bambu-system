// Tipos y estados de las propuestas del agente. Los reexporta proposals.ts.
export const AGENT_PROPOSAL_KINDS = [
  "CREATE_BUDGET",
  "UPDATE_BUDGET",
  "DUPLICATE_BUDGET",
  "PUBLISH_OFFICIAL_BUDGET",
  "UPDATE_VISIT",
  "ARCHIVE_VISIT",
  "CREATE_VISITS",
  "UPDATE_VISITS",
  "SAVE_MEMORY",
  "CHANGE_INSTRUCTIONS",
  "SAVE_PRODUCT",
  "SAVE_PACKAGE",
] as const;

export type AgentProposalKind = (typeof AGENT_PROPOSAL_KINDS)[number];

export const AGENT_PROPOSAL_STATUSES = [
  "PENDING", "EXECUTING", "CONFIRMED", "REJECTED", "EXPIRED", "FAILED",
] as const;

export type AgentProposalStatus = (typeof AGENT_PROPOSAL_STATUSES)[number];

export const PROPOSAL_STATUS_LABELS: Record<AgentProposalStatus, string> = {
  PENDING: "pendiente de confirmar",
  EXECUTING: "ejecutándose",
  CONFIRMED: "confirmada",
  REJECTED: "rechazada",
  EXPIRED: "vencida",
  FAILED: "falló",
};

// A las 24 horas vence: el presupuesto y los precios pueden haber cambiado, y
// confirmar algo viejo sorprende.
export const PROPOSAL_TTL_MS = 24 * 60 * 60 * 1000;

export const getProposalExpiry = (from: Date) => new Date(from.getTime() + PROPOSAL_TTL_MS);
