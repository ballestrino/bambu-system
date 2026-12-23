import {
  describeAddedTeam,
  describeProductItem,
  describeTransportItem,
} from "@/lib/agent/budget-line-texts";
import type { describeBudgetInputs } from "@/lib/agent/budget-inputs";
import type { LineField } from "@/lib/agent/budget-line-diff";
import { readProductItems, readTransportItems } from "@/lib/budget-lines";

// Las líneas de equipo, transporte y productos de un presupuesto en las
// tarjetas. Una salida anterior a las líneas no las trae y no muestra nada.
type LineInputs = Partial<Pick<ReturnType<typeof describeBudgetInputs>, "team" | "transportItems" | "productItems">>;

const SHOWN_LINES = 6;

const linesFromInputs = (inputs: LineInputs): { field: LineField; label: string; lines: string[] }[] => [
  { field: "team", label: "Otras líneas del equipo", lines: describeAddedTeam(inputs.team) },
  { field: "transport_items", label: "Transporte", lines: (readTransportItems(inputs.transportItems) ?? []).map(describeTransportItem) },
  { field: "product_items", label: "Productos", lines: (readProductItems(inputs.productItems) ?? []).map(describeProductItem) },
];

// except: las que ya se muestran como cambio, antes y después.
export function AgentBudgetLines({ inputs, except = [] }: { inputs: LineInputs; except?: string[] }) {
  const groups = linesFromInputs(inputs).filter(({ field, lines }) => lines.length > 0 && !except.includes(field));
  if (!groups.length) return null;
  return (
    <dl className="space-y-2 rounded-[10px] bg-ops-canvas px-3 py-2.5 text-xs">
      {groups.map(({ field, label, lines }) => (
        <div key={field}>
          <dt className="text-ops-text-muted">{label}</dt>
          {lines.slice(0, SHOWN_LINES).map((line, index) => (
            <dd key={index} className="mt-0.5 break-words tabular-nums">
              {line}
            </dd>
          ))}
          {lines.length > SHOWN_LINES && (
            <dd className="mt-0.5 text-ops-text-muted">y {lines.length - SHOWN_LINES} más</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
