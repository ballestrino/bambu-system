"use client";

import type { FileUIPart } from "ai";
import { useState } from "react";
import { toast } from "sonner";

import { uploadAgentSpreadsheet } from "@/components/agent/agent-uploads";
import {
  AGENT_MAX_SPREADSHEETS,
  AGENT_SPREADSHEET_MAX_BYTES,
  isSpreadsheetFileName,
  SPREADSHEET_FORMAT_MESSAGE,
  SPREADSHEET_TOO_LARGE_MESSAGE,
  TOO_MANY_SPREADSHEETS_MESSAGE,
} from "@/lib/agent/spreadsheet-rules";

// Las planillas .xlsx del composer (feature 79): se suben tal cual apenas se
// eligen, una por pedido, como las imágenes. part es null mientras sube.
export type ComposerSheet = { localId: string; name: string; part: FileUIPart | null };

let nextLocalId = 0;

export const useComposerSheets = () => {
  const [sheets, setSheets] = useState<ComposerSheet[]>([]);
  const drop = (localId: string) => setSheets((current) => current.filter((sheet) => sheet.localId !== localId));

  const upload = async (localId: string, file: File) => {
    try {
      const part = await uploadAgentSpreadsheet(file);
      setSheets((current) => current.map((sheet) => (sheet.localId === localId ? { ...sheet, part } : sheet)));
    } catch (error) {
      toast.error(`${file.name}: ${error instanceof Error ? error.message : "no se pudo adjuntar."}`);
      drop(localId);
    }
  };

  // Solo .xlsx y de hasta 3 MB; las que no entran en el tope no se agregan.
  const add = (files: FileList | File[]) => {
    const chosen = [...files];
    if (chosen.some((file) => !isSpreadsheetFileName(file.name))) toast.error(SPREADSHEET_FORMAT_MESSAGE);
    if (chosen.some((file) => file.size > AGENT_SPREADSHEET_MAX_BYTES)) toast.error(SPREADSHEET_TOO_LARGE_MESSAGE);
    const valid = chosen.filter((file) => isSpreadsheetFileName(file.name) && file.size <= AGENT_SPREADSHEET_MAX_BYTES);
    const free = AGENT_MAX_SPREADSHEETS - sheets.length;
    if (valid.length > free) toast.error(TOO_MANY_SPREADSHEETS_MESSAGE);
    const accepted = valid
      .slice(0, Math.max(free, 0))
      .map((file) => ({ file, sheet: { localId: `xlsx-${nextLocalId++}`, name: file.name, part: null } }));
    if (!accepted.length) return;
    setSheets((current) => [...current, ...accepted.map(({ sheet }) => sheet)]);
    accepted.forEach(({ file, sheet }) => void upload(sheet.localId, file));
  };

  return {
    sheets,
    parts: sheets.flatMap((sheet) => (sheet.part ? [sheet.part] : [])),
    uploading: sheets.some((sheet) => !sheet.part),
    full: sheets.length >= AGENT_MAX_SPREADSHEETS,
    add,
    // Una quitada antes de enviar queda subida sin mensaje: se borra a las 24 horas.
    remove: drop,
    clear: () => setSheets([]),
  };
};
