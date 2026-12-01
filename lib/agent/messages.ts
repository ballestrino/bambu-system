import type { InferUITools, UIDataTypes, UIMessage } from "ai";

import type { AgentSkillId } from "@/lib/agent/skills/types";
import type { AgentTools } from "@/lib/agent/tools";
import type { TurnUsageSummary } from "@/lib/agent/usage-collector";
import type { RecordedAgentMode } from "@/lib/ai/modes";

// El UIMessage del agente y su conversión a fila de AgentMessage. Solo tipos
// del SDK: lo usan la ruta y, más adelante, el cliente.
export type AgentMessageMetadata = {
  // Puede ser un modo retirado: los mensajes viejos conservan el suyo.
  mode?: RecordedAgentMode;
  skill?: AgentSkillId;
  createdAt?: string;
  usage?: TurnUsageSummary;
  // La respuesta se detuvo antes de terminar (Stop o pedido cortado).
  stopped?: boolean;
  // Cuántas veces el turno siguió solo (lib/agent/auto-continue.ts).
  autoContinues?: number;
};

export type AgentUITools = InferUITools<AgentTools>;

export type AgentUIMessage = UIMessage<AgentMessageMetadata, UIDataTypes, AgentUITools>;

export type AgentMessageRole = "USER" | "ASSISTANT" | "SYSTEM";

const ROLE_TO_UI = { USER: "user", ASSISTANT: "assistant", SYSTEM: "system" } as const;

const ROLE_TO_DB = { user: "USER", assistant: "ASSISTANT", system: "SYSTEM" } as const;

export const toDbMessageRole = (role: AgentUIMessage["role"]): AgentMessageRole =>
  ROLE_TO_DB[role];

export type AgentMessageRow = {
  id: string;
  role: AgentMessageRole;
  parts: unknown;
  metadata: unknown;
};

export const rowToAgentMessage = (row: AgentMessageRow): AgentUIMessage => ({
  id: row.id,
  role: ROLE_TO_UI[row.role],
  parts: (Array.isArray(row.parts) ? row.parts : []) as AgentUIMessage["parts"],
  metadata: (row.metadata ?? undefined) as AgentMessageMetadata | undefined,
});

// El texto plano del mensaje, para títulos, búsquedas y vistas previas.
export const getMessageText = (message: Pick<AgentUIMessage, "parts">) =>
  message.parts
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("\n\n")
    .trim();

// Las imágenes adjuntas del mensaje (partes file de tipo imagen).
export const getMessageImages = (message: Pick<AgentUIMessage, "parts">) =>
  message.parts.flatMap((part) =>
    part.type === "file" && part.mediaType.startsWith("image/") ? [part] : []
  );

// Las planillas .xlsx adjuntas del mensaje (feature 79).
export const getMessageSpreadsheets = (message: Pick<AgentUIMessage, "parts">) =>
  message.parts.flatMap((part) => (part.type === "file" && !part.mediaType.startsWith("image/") ? [part] : []));

// "Imagen adjunta" o "3 imágenes adjuntas": lo que dice un mensaje sin texto.
export const formatImageCount = (count: number) =>
  count === 1 ? "Imagen adjunta" : `${count} imágenes adjuntas`;
