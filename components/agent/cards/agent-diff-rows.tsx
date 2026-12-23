import { formatChangeValue } from "@/components/agent/format";
import { isLineField } from "@/lib/agent/budget-line-diff";
import type { ProposalChange } from "@/lib/agent/proposals";

export type DiffRow = {
  key: string;
  label: string;
  before: React.ReactNode;
  after: React.ReactNode;
  // Varias líneas por lado: el antes y el después van uno debajo del otro.
  stacked?: boolean;
};

export const changeRows = (changes: ProposalChange[]): DiffRow[] =>
  changes.map((change) => ({
    key: change.field,
    label: change.label,
    before: formatChangeValue(change.field, change.before),
    after: formatChangeValue(change.field, change.after),
    stacked: isLineField(change.field),
  }));

// Antes → después, en una lista con bordes.
export function DiffRows({ rows }: { rows: DiffRow[] }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-ops-border text-[13px] tabular-nums">
      {rows.map((row) =>
        row.stacked ? (
          <div key={row.key} className="border-b border-ops-border px-3 py-2 last:border-b-0">
            <p className="text-ops-text-muted">{row.label}</p>
            <div className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
              <span className="text-ops-text-muted">Antes</span>
              <span className="break-words whitespace-pre-line text-ops-text-muted">{row.before}</span>
              <span className="text-ops-text-muted">Ahora</span>
              <strong className="font-semibold break-words whitespace-pre-line">{row.after}</strong>
            </div>
          </div>
        ) : (
          <div key={row.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-ops-border px-3 py-2 last:border-b-0">
            <span className="text-ops-text-muted">{row.label}</span>
            <span className="text-right">
              <span className="text-ops-text-muted">{row.before}</span>
              {" → "}
              <strong className="font-semibold">{row.after}</strong>
            </span>
          </div>
        )
      )}
    </div>
  );
}
