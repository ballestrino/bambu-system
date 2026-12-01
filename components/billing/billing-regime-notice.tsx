import { getRegimeTotals } from "@/components/billing/billing-draft-model";
import { formatMoney } from "@/components/billing/billing-format";
import type { DraftRow } from "@/lib/billing/billing-month-view";

// Régimen general desde el 16/11/2026 (56, docs/billing-general-regime.md):
// el primer mes repetido de lo emitido con IVA mínimo pasa a 22 % con el
// mismo precio sin IVA, y una factura que quedó con IVA mínimo no sale.
export const BillingRegimeNotice = ({ rows }: { rows: DraftRow[] }) => {
  const { changed, ivaMinimo, tax } = getRegimeTotals(rows);
  if (!changed && !ivaMinimo) return null;

  return (
    <div className="flex flex-col gap-1 rounded-[var(--ops-radius-panel)] border border-ops-bamboo/30 bg-ops-bamboo-soft px-4 py-3 text-sm text-ops-bamboo-strong" role="status">
      {changed ? (
        <p>
          <strong>Primer mes con IVA:</strong> {changed === 1 ? "1 factura pasa" : `${changed} facturas pasan`} a 22 % · +{" "}
          <span className="tabular-nums">{formatMoney(tax)}</span> de IVA. El precio sin IVA queda igual.
        </p>
      ) : null}
      {ivaMinimo ? (
        <p className="text-amber-800 dark:text-amber-200">
          {ivaMinimo === 1 ? "1 factura sigue" : `${ivaMinimo} facturas siguen`} con IVA mínimo y no sale: {ivaMinimo === 1 ? "abrila" : "abrilas"} y elegí
          &quot;3 · Básica 22%&quot; en cada ítem.
        </p>
      ) : null}
    </div>
  );
};
