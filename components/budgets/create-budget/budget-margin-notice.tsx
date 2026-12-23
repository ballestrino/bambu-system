"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { useBudgetCostSettings } from "@/components/budgets/common/budget-cost-settings-context";
import { BudgetMarginWarning } from "@/components/budgets/common/budget-margin-warning";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { marginsFromTotals } from "@/lib/budget-margin";
import { cn } from "@/lib/utils";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// El aviso de margen bajo en vivo, mientras se arma el presupuesto: uno por
// opción (sin productos y, si hay, con productos), con los cortes de
// Configuración. No bloquea guardar.
export const BudgetMarginNotice = ({ className }: { className?: string }) => {
  const { control } = useFormContext<BudgetFormValues>();
  const values = useWatch({ control });
  const thresholds = useBudgetCostSettings();
  const margins = marginsFromTotals(calculateBudgetTotals(values));
  const options = [
    { key: "service", label: margins.withProducts ? "sin productos" : undefined, pair: margins.service },
    ...(margins.withProducts ? [{ key: "products", label: "con productos", pair: margins.withProducts }] : []),
  ];

  return (
    <div className={cn("flex flex-col gap-2 empty:hidden", className)}>
      {options.map((option) => (
        <BudgetMarginWarning
          key={option.key}
          option={option.label}
          priceMargin={option.pair.priceMargin}
          thresholds={thresholds}
        />
      ))}
    </div>
  );
};
