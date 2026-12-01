import "server-only";

import { agentAttachmentUrl } from "@/lib/agent/attachment-rules";
import { loadAttachmentData } from "@/lib/agent/attachment-store";
import { selectHistoryImageIds, withInlineImages } from "@/lib/agent/history-images";
import { hasSpreadsheetParts, selectHistorySpreadsheetIds, withSpreadsheetText } from "@/lib/agent/history-spreadsheets";
import type { AgentUIMessage } from "@/lib/agent/messages";
import { parseSpreadsheet } from "@/lib/agent/spreadsheet-read";
import { formatSpreadsheetForModel } from "@/lib/agent/spreadsheet-text";

// Las planillas recientes como tabla de texto (79); las demás, un aviso.
const inlineSpreadsheets = async (messages: AgentUIMessage[], userId: string) => {
  if (!hasSpreadsheetParts(messages)) return messages;
  const ids = selectHistorySpreadsheetIds(messages);
  const files = await loadAttachmentData(ids, userId);
  const names = new Map(
    messages.flatMap((message) => message.parts.flatMap((part) => (part.type === "file" ? [[part.url, part.filename ?? null] as const] : [])))
  );
  const texts = new Map<string, string | null>();
  for (const id of ids) {
    const file = files.get(id);
    const filename = names.get(agentAttachmentUrl(id)) ?? null;
    try {
      texts.set(id, file ? formatSpreadsheetForModel({ filename, id, workbook: await parseSpreadsheet(file.data) }) : null);
    } catch {
      texts.set(id, null);
    }
  }
  return withSpreadsheetText(messages, texts);
};

// El historial que se convierte para el modelo, con las imágenes recientes
// como data URL y las planillas como texto. La base y el stream conservan las
// direcciones.
export const inlineHistoryImages = async (messages: AgentUIMessage[], userId: string) => {
  const withSheets = await inlineSpreadsheets(messages, userId);
  const selected = selectHistoryImageIds(withSheets);
  if (!selected.length && !withSheets.some((message) => message.parts.some((part) => part.type === "file"))) {
    return withSheets;
  }
  return withInlineImages(withSheets, selected, await loadAttachmentData(selected, userId));
};
