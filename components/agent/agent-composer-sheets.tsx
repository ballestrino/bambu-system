"use client";

import { FileSpreadsheet, Loader2, X } from "lucide-react";

import type { ComposerSheet } from "@/components/agent/hooks/use-composer-sheets";

// Las planillas elegidas, antes de enviar (feature 79): nombre, un indicador
// mientras suben y una X para quitarlas.
export function AgentComposerSheets({ sheets, onRemove }: { sheets: ComposerSheet[]; onRemove: (localId: string) => void }) {
  if (!sheets.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 px-1.5 pt-1.5">
      {sheets.map((sheet) => (
        <span key={sheet.localId} className="inline-flex max-w-full items-center gap-1.5 rounded-lg border bg-muted py-1 pr-1 pl-2 text-xs">
          {sheet.part ? (
            <FileSpreadsheet className="size-4 shrink-0 text-ops-bamboo-strong" aria-hidden />
          ) : (
            <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-label="Subiendo planilla" />
          )}
          <span className="min-w-0 truncate">{sheet.name}</span>
          <button
            type="button"
            onClick={() => onRemove(sheet.localId)}
            className="grid size-6 shrink-0 place-items-center rounded-full hover:bg-background"
            aria-label={`Quitar ${sheet.name}`}
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </span>
      ))}
    </div>
  );
}
