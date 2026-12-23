"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { formatBudgetMoney } from "@/components/budgets/create-budget/budget-summary-model";
import { CreatorSegmented } from "@/components/budgets/create-budget/creator-ui";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import {
  markupForPriceMargin,
  marginsFromTotals,
  MARGIN_MODE_LABELS,
  priceMarginForMarkup,
  readMarginMode,
  type BudgetMarginMode,
} from "@/lib/budget-margin";
import { formatMarginPair } from "@/lib/budget-margin-level";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

const setOptions = { shouldDirty: true, shouldValidate: true } as const;

const MODES: { label: string; value: BudgetMarginMode }[] = [
  { label: MARGIN_MODE_LABELS.price_margin, value: "price_margin" },
  { label: MARGIN_MODE_LABELS.cost_markup, value: "cost_markup" },
];

// El porcentaje de la tarjeta "Ganancia": el margen sobre precio o el recargo
// sobre costo, según "Calcular por". El precio sale siempre del recargo
// (revenue_percent); con margen, el recargo es M ÷ (1 − M − IRAE).
export const useBudgetMarginInput = () => {
  const form = useFormContext<BudgetFormValues>();
  const [mode, markup, irae] = useWatch({ control: form.control, name: ["margin_mode", "revenue_percent", "irae_percent"] });
  const marginMode = readMarginMode(mode);
  const revenue = Number(markup) || 0;
  const value = marginMode === "price_margin" ? priceMarginForMarkup(revenue, irae) : revenue;
  const toMarkup = (percent: number) => (marginMode === "price_margin" ? markupForPriceMargin(percent, irae) : Math.max(0, percent));
  return { label: MARGIN_MODE_LABELS[marginMode], marginMode, toMarkup, value };
};

// "Calcular por": cambia solo el porcentaje que se escribe; el precio queda igual.
export const BudgetMarginModeField = () => {
  const form = useFormContext<BudgetFormValues>();
  const mode = readMarginMode(useWatch({ control: form.control, name: "margin_mode" }));

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="text-[13px] font-semibold text-ops-text">Calcular por</span>
      <CreatorSegmented
        label="Calcular por"
        onChange={(next) => form.setValue("margin_mode", next, setOptions)}
        options={MODES}
        value={mode}
      />
    </div>
  );
};

// La ganancia con los dos porcentajes, de cada opción. Con un precio fijo es
// donde se ven los dos.
export const BudgetMarginSummary = () => {
  const { control } = useFormContext<BudgetFormValues>();
  const values = useWatch({ control });
  const totals = calculateBudgetTotals(values);
  const margins = marginsFromTotals(totals);
  const lines = [
    { key: "service", label: margins.withProducts ? "Sin productos" : "Ganancia", pair: margins.service },
    ...(margins.withProducts ? [{ key: "products", label: "Con productos", pair: margins.withProducts }] : []),
  ];

  return (
    <div className="flex flex-col gap-1 rounded-xl bg-ops-bamboo-soft px-3 py-2.5 text-[13px] text-ops-bamboo-strong">
      {lines.map((line) => (
        <p className="flex flex-wrap items-baseline gap-x-2" key={line.key}>
          <span className="font-semibold">{line.label}</span>
          <span className="font-semibold tabular-nums">{formatBudgetMoney(line.pair.profit)}</span>
          <span className="text-ops-text">{formatMarginPair(line.pair)}</span>
        </p>
      ))}
    </div>
  );
};
