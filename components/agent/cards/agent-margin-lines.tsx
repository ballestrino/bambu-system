import { MarginWarningBox } from "@/components/budgets/common/budget-margin-warning";
import { calculationMargins, type AgentOptionMargins } from "@/lib/agent/budget-margins";
import type { BudgetCalculation } from "@/lib/agent/budget-calculation";
import { formatMarginPair } from "@/lib/budget-margin-level";

// "20,1% del precio · 26,1% sobre el costo" de una opción de un cálculo.
export const describeOptionMargins = (option: AgentOptionMargins) =>
  formatMarginPair({ priceMargin: option.priceMarginPercent, costMarkup: option.costMarkupPercent });

type Calculation = Parameters<typeof calculationMargins>[0];

// Los dos porcentajes de cada opción y, si los hay, los avisos de margen bajo
// con su color, antes de que se confirme nada. Un cálculo viejo los arma con
// sus importes.
export function AgentMarginLines({ calculation }: { calculation: Calculation | BudgetCalculation }) {
  const margins = calculationMargins(calculation);
  const options = [
    { key: "without", label: margins.withProducts ? "Sin productos" : "Ganancia", option: margins.withoutProducts },
    ...(margins.withProducts ? [{ key: "with", label: "Con productos", option: margins.withProducts }] : []),
  ];

  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex flex-col gap-0.5 text-xs text-ops-text-muted tabular-nums">
        {options.map((item) => (
          <span key={item.key}>
            <span className="font-semibold text-ops-text">{item.label}:</span> {describeOptionMargins(item.option)}
          </span>
        ))}
      </p>
      {options.map((item) => (
        <MarginWarningBox
          className="p-2 text-xs"
          key={`warning-${item.key}`}
          option={margins.withProducts ? item.label.toLowerCase() : undefined}
          warning={item.option.warning}
        />
      ))}
    </div>
  );
}
