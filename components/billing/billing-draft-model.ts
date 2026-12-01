import type { OpsTone } from "@/components/ops/shared/ops-theme";
import type { DraftRow } from "@/lib/billing/billing-month-view";
import type { RepeatSkipKind } from "@/lib/billing/draft-repeat";

const SKIP_TONES: Record<RepeatSkipKind, OpsTone> = {
  annulled: "archived",
  billed: "active",
  no_items: "warning",
  note: "archived",
};

// El chip de una fila: por qué no va, que sigue con IVA mínimo (no sale, 56)
// o que el precio cambió contra el mes pasado.
export const getDraftRowChip = (row: DraftRow): { label: string; tone: OpsTone } | null =>
  row.skip
    ? { label: row.skip.label, tone: SKIP_TONES[row.skip.kind] }
    : row.ivaMinimo && row.status === "DRAFT"
      ? { label: "IVA mínimo", tone: "warning" }
    : row.priceChanged
      ? { label: "Precio cambiado", tone: "warning" }
      : null;

export const isDraftRowLocked = (row: DraftRow, draftStatus: string) =>
  draftStatus !== "DRAFT" || row.status !== "DRAFT";

// Se abre en el editor lateral (49): un borrador abierto, e-Factura o
// e-Ticket, en pesos o dólares (lo que admite el formulario de Nueva factura).
export const canEditDraftRow = (row: DraftRow, draftStatus: string) =>
  !isDraftRowLocked(row, draftStatus) && (row.cfeType === 101 || row.cfeType === 111) && (row.currency === "UYU" || row.currency === "USD");

// Lo que sale al tocar "Emitir": marcadas y todavía en borrador.
export const getMarkedRows = (rows: DraftRow[]) => rows.filter((row) => row.selected && row.status === "DRAFT");

export const getDraftTotals = (rows: DraftRow[]) => {
  const marked = getMarkedRows(rows);
  return {
    amount: Math.round(marked.reduce((sum, row) => sum + row.total, 0) * 100) / 100,
    subtotal: Math.round(marked.reduce((sum, row) => sum + row.subtotal, 0) * 100) / 100,
    count: marked.length,
    eFactura: marked.filter((row) => row.cfeType === 111).length,
    eTicket: marked.filter((row) => row.cfeType === 101).length,
  };
};

// El paso a régimen general en el borrador (56): las marcadas que Repetir
// pasó a 22 % con el IVA que suman, y las que siguen con IVA mínimo.
export const getRegimeTotals = (rows: DraftRow[]) => {
  const changed = getMarkedRows(rows).filter((row) => row.regimeChange);
  return {
    changed: changed.length,
    ivaMinimo: rows.filter((row) => row.status === "DRAFT" && row.ivaMinimo).length,
    tax: Math.round(changed.reduce((sum, row) => sum + row.total - row.subtotal, 0) * 100) / 100,
  };
};
