import { parseAgentAttachmentId } from "@/lib/agent/attachment-rules";
import type { AgentUIMessage } from "@/lib/agent/messages";
import { isAgentSpreadsheetMediaType, MAX_HISTORY_SPREADSHEETS } from "@/lib/agent/spreadsheet-rules";
import { missingSpreadsheetText, olderSpreadsheetText } from "@/lib/agent/spreadsheet-text";

// Qué planillas del historial ve el modelo enteras (feature 79). Puro: lo
// prueba el check; leerlas y pasarlas a texto lo hace model-attachments.ts.
// Ninguna planilla llega al modelo como archivo: los proveedores no las leen.
type Part = AgentUIMessage["parts"][number];

const spreadsheetId = (part: Part) =>
  part.type === "file" && isAgentSpreadsheetMediaType(part.mediaType) ? parseAgentAttachmentId(part.url) : null;

export const hasSpreadsheetParts = (messages: AgentUIMessage[]) =>
  messages.some((message) => message.parts.some((part) => part.type === "file" && isAgentSpreadsheetMediaType(part.mediaType)));

// Las más nuevas primero.
export const selectHistorySpreadsheetIds = (messages: AgentUIMessage[], max = MAX_HISTORY_SPREADSHEETS) => {
  const ids: string[] = [];
  for (const message of [...messages].reverse()) {
    if (message.role !== "user") continue;
    for (const part of [...message.parts].reverse()) {
      const id = spreadsheetId(part);
      if (id && !ids.includes(id) && ids.length < max) ids.push(id);
    }
  }
  return ids;
};

// Cada planilla pasa a ser texto: la tabla si es de las elegidas (en `texts`)
// y null si no se pudo leer; una que no está en `texts` es vieja: un aviso con
// su id.
export const withSpreadsheetText = (messages: AgentUIMessage[], texts: ReadonlyMap<string, string | null>): AgentUIMessage[] =>
  messages.map((message) => {
    if (!message.parts.some((part) => part.type === "file" && isAgentSpreadsheetMediaType(part.mediaType))) return message;
    return {
      ...message,
      parts: message.parts.map((part) => {
        if (part.type !== "file" || !isAgentSpreadsheetMediaType(part.mediaType)) return part;
        const id = spreadsheetId(part);
        const filename = part.filename ?? null;
        if (!id) return { type: "text" as const, text: missingSpreadsheetText(filename) };
        if (!texts.has(id)) return { type: "text" as const, text: olderSpreadsheetText(filename, id) };
        return { type: "text" as const, text: texts.get(id) ?? missingSpreadsheetText(filename) };
      }),
    };
  });
