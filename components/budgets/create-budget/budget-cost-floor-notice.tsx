"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { TriangleAlert } from "lucide-react";

import { useBudgetCostSettings } from "@/components/budgets/common/budget-cost-settings-context";
import { formatBudgetDecimal } from "@/components/budgets/create-budget/budget-summary-model";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { calculateCostFloor, isBelowCostFloor } from "@/lib/budget-cost-floor";
import { cn } from "@/lib/utils";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Aviso cuando el precio hora del servicio (sin IVA ni productos) no cubre el
// piso de costo de hoy: hora nominal, cargas, licencia, gastos generales e
// IRAE de Configuración, sin ganancia. Pasa con una hora nominal vieja, un
// renglón apagado o un presupuesto de antes de la licencia.
export const BudgetCostFloorNotice = ({ className }: { className?: string }) => {
  const { control } = useFormContext<BudgetFormValues>();
  const values = useWatch({ control });
  const settings = useBudgetCostSettings();
  const hourly = calculateBudgetTotals(values).hourlyPriceNoTaxService;
  const floor = calculateCostFloor(values, settings);

  if (!isBelowCostFloor(hourly, floor)) return null;

  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-[13px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100",
        className
      )}
      role="alert"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      <p>
        <strong className="font-semibold">Bajo el costo real.</strong> El precio hora es $ {formatBudgetDecimal(hourly)} y el piso con
        los valores de hoy es $ {formatBudgetDecimal(floor.hourly)} por hora sin IVA (hora nominal $ {formatBudgetDecimal(settings.nominalHour)},
        cargas, licencia, gastos generales e IRAE, sin ganancia). A este precio se pierde plata.
      </p>
    </div>
  );
};
