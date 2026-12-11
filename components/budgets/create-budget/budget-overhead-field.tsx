"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { Plus } from "lucide-react";

import { useBudgetCostSettings } from "@/components/budgets/common/budget-cost-settings-context";
import { formatBudgetMoney, formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { CreatorAffixInput, CreatorField, creatorOutlineButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { hasBudgetValue } from "@/lib/budget-real-cost";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

const setOptions = { shouldDirty: true, shouldValidate: true } as const;

// Gastos generales: la parte de los gastos fijos de la empresa (contador,
// Biller, supervisión, deudas del BPS) que le toca a cada hora del servicio.
// Un presupuesto guardado antes los tiene en null y ofrece sumarlos.
export const BudgetOverheadField = () => {
  const { control, register, setValue } = useFormContext<BudgetFormValues>();
  const values = useWatch({ control });
  const settings = useBudgetCostSettings();
  const totals = calculateBudgetTotals(values);

  if (!hasBudgetValue(values.overhead_per_hour)) {
    return (
      <CreatorField
        hint={`Sin sumar: el presupuesto es de antes de los gastos generales. Sumarlos pone $ ${formatBudgetNumber(settings.overheadPerHour)} por hora y el precio sube con la misma ganancia.`}
        label="Gastos generales"
      >
        <button
          className={`${creatorOutlineButtonClass} w-fit`}
          onClick={() => setValue("overhead_per_hour", settings.overheadPerHour, setOptions)}
          type="button"
        >
          <Plus className="size-4" />
          Sumar gastos generales
        </button>
      </CreatorField>
    );
  }

  return (
    <CreatorField
      hint={`${formatBudgetNumber(totals.totalHours)} hs del mes × $ ${formatBudgetNumber(totals.overheadPerHour)} = ${formatBudgetMoney(totals.overheadCost)}. Contador, Biller, supervisión y deudas del BPS.`}
      htmlFor="budget-overhead"
      label="Gastos generales"
    >
      <CreatorAffixInput
        id="budget-overhead"
        inputMode="decimal"
        min={0}
        prefix="$"
        suffix="por hora"
        type="number"
        wrapperClassName="w-full sm:w-[220px]"
        {...register("overhead_per_hour", { setValueAs: (value) => (value === "" ? 0 : Number(value)) })}
      />
    </CreatorField>
  );
};
