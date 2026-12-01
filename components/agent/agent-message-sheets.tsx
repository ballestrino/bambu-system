import type { FileUIPart } from "ai";
import { FileSpreadsheet } from "lucide-react";

// Las planillas de un mensaje del usuario (feature 79): tocar una la descarga
// (la ruta pide sesión y la sirve solo a quien la subió).
export function AgentMessageSheets({ sheets }: { sheets: FileUIPart[] }) {
  if (!sheets.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {sheets.map((sheet) => (
        <a
          key={sheet.url}
          href={sheet.url}
          download={sheet.filename || "planilla.xlsx"}
          className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-ops-surface/15 px-2 py-1 text-xs font-medium underline-offset-2 hover:underline"
        >
          <FileSpreadsheet className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 truncate">{sheet.filename || "Planilla adjunta"}</span>
        </a>
      ))}
    </div>
  );
}
