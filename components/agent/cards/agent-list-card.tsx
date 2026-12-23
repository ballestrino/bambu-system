import { List } from "lucide-react";
import Link from "next/link";

import { AgentCard, CardNote } from "@/components/agent/cards/agent-card";
import { AgentOpenBudgetButton } from "@/components/agent/cards/agent-open-budget-button";
import { listFigure } from "@/components/agent/cards/list-figure";
import { LIST_KINDS } from "@/components/agent/cards/list-kinds";
import { formatMoney } from "@/components/agent/format";
import type { ListCardData } from "@/components/agent/types";

const SHOWN_ROWS = 10;

export function AgentListCard({ data }: { data: ListCardData }) {
  const kind = LIST_KINDS[data.kind] ?? { title: "Resultados", primary: () => null, detail: () => "" };
  const shown = data.rows.slice(0, SHOWN_ROWS);
  const hidden = data.total - shown.length;
  return (
    <AgentCard
      collapsed
      figure={listFigure(data, kind.amount)}
      icon={List}
      title={kind.title}
      subtitle={`${data.total} ${data.total === 1 ? "resultado" : "resultados"}${data.day ?? data.month ? ` · ${data.day ?? data.month}` : ""}`}
    >
      {shown.length === 0 ? (
        <CardNote>No hay resultados.</CardNote>
      ) : (
        <ul className="divide-y">
          {shown.map((row, index) => {
            const label = kind.primary(row) ?? "Sin nombre";
            const href = kind.href?.(row);
            const budget = kind.budget?.(row);
            return (
              <li key={String(row.id ?? index)} className="flex items-baseline justify-between gap-3 py-1.5 text-xs">
                <div className="min-w-0">
                  {budget ? (
                    <AgentOpenBudgetButton slug={budget} variant="text" className="font-medium">
                      {label}
                    </AgentOpenBudgetButton>
                  ) : href ? (
                    <Link href={href} className="block truncate font-medium underline-offset-4 hover:underline">
                      {label}
                    </Link>
                  ) : (
                    <p className="truncate font-medium">{label}</p>
                  )}
                  <p className="truncate text-muted-foreground">{kind.detail(row) || "—"}</p>
                </div>
                {kind.amount && <span className="shrink-0 tabular-nums">{formatMoney(kind.amount(row))}</span>}
              </li>
            );
          })}
        </ul>
      )}
      {data.warnings?.map((warning) => (
        <CardNote key={warning} tone="warning">
          {warning}
        </CardNote>
      ))}
      {typeof data.recordedTotal === "number" && (
        <CardNote>Total registrado: {formatMoney(data.recordedTotal)}</CardNote>
      )}
      {(hidden > 0 || data.truncated) && (
        <CardNote>
          {hidden > 0 ? `Y ${hidden} más.` : "Hay más resultados."} Pedile al asistente que filtre.
        </CardNote>
      )}
    </AgentCard>
  );
}

