import { formatMoney } from "@/components/agent/format";
import type { ProposalSummary } from "@/lib/agent/proposals";

type Catalog = NonNullable<ProposalSummary["catalog"]>;

const ROW = "flex items-baseline justify-between gap-3 border-b border-ops-border px-3 py-2 last:border-b-0";

// Cómo queda el producto (sus datos y el precio) o el paquete (sus productos y
// la suma). Lo que cambia va arriba, antes y después.
export function AgentCatalogDetails({ catalog }: { catalog: Catalog }) {
  const rows = [
    ...catalog.facts.map(({ label, value }) => ({ label, value })),
    ...catalog.lines.map(({ label, amount }) => ({ label, value: formatMoney(amount) })),
  ];
  return (
    <dl className="overflow-hidden rounded-[10px] border border-ops-border text-[13px] tabular-nums">
      {rows.map((row, index) => (
        <div key={`${index}-${row.label}`} className={ROW}>
          <dt className="min-w-0 break-words text-ops-text-muted">{row.label}</dt>
          <dd className="min-w-0 text-right font-medium break-words">{row.value}</dd>
        </div>
      ))}
      <div className={`${ROW} bg-ops-canvas`}>
        <dt className="font-semibold">{catalog.type === "package" ? "Total" : "Precio"}</dt>
        <dd className="shrink-0 text-right">
          <strong className="font-semibold">{formatMoney(catalog.net)} + IVA</strong>
          <span className="block text-xs text-ops-text-muted">con IVA {formatMoney(catalog.gross)}</span>
        </dd>
      </div>
    </dl>
  );
}
