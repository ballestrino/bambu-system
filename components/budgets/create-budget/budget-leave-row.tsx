"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { Plus } from "lucide-react";

import { useBudgetCostSettings } from "@/components/budgets/common/budget-cost-settings-context";
import { formatBudgetMoney, formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { CreatorAffixInput, creatorOutlineButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { hasBudgetValue } from "@/lib/budget-real-cost";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

const setOptions = { shouldDirty: true, shouldValidate: true } as const;

// La licencia va con los aportes: 20 días pagos sin trabajar y la suplente que
// los cubre, en % de la mano de obra. Un presupuesto guardado antes la tiene en
// null: sumarla pone el % de Configuración y el precio sube con la misma ganancia.
export const BudgetLeaveRow = ({ amount }: { amount: number }) => {
  const { control, register, setValue } = useFormContext<BudgetFormValues>();
  const leave = useWatch({ control, name: "leave_contribution" });
  const settings = useBudgetCostSettings();

  if (!hasBudgetValue(leave)) {
    return (
      <div className="flex flex-wrap items-center gap-3 border-t border-ops-border px-3.5 py-3">
        <div className="min-w-[180px] flex-1">
          <p className="text-sm font-semibold text-ops-text">Licencia</p>
          <p className="text-[12.5px] text-ops-text-muted">
            Sin sumar: el presupuesto es de antes de la licencia. Sumarla pone {formatBudgetNumber(settings.leavePercent)}% de la
            mano de obra y el precio sube con la misma ganancia.
          </p>
        </div>
        <button
          className={creatorOutlineButtonClass}
          onClick={() => setValue("leave_contribution", settings.leavePercent, setOptions)}
          type="button"
        >
          <Plus className="size-4" />
          Sumar licencia
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-ops-border px-3.5 py-3">
      <div className="min-w-[180px] flex-1 sm:pl-[52px]">
        <p className="text-sm font-semibold text-ops-text">Licencia</p>
        <p className="text-[12.5px] text-ops-text-muted">20 días pagos sin trabajar y la suplente que los cubre. Se suma al costo.</p>
      </div>
      <CreatorAffixInput
        aria-label="Porcentaje de licencia"
        inputMode="decimal"
        min={0}
        step="0.001"
        suffix="%"
        type="number"
        wrapperClassName="w-[110px]"
        {...register("leave_contribution", { setValueAs: (value) => (value === "" ? 0 : Number(value)) })}
      />
      <span className="w-[84px] text-right text-sm font-semibold tabular-nums text-ops-text">{formatBudgetMoney(amount)}</span>
    </div>
  );
};
