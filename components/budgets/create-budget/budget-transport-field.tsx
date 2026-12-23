"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { Calculator } from "lucide-react";

import { formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { CreatorAffixInput, CreatorField, creatorOutlineButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { calculateEstimates } from "@/lib/budget-calculations";
import { teamMonthlyTrips } from "@/lib/budget-team";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

export const BudgetTransportField = () => {
  const { control, getValues, register, setValue } = useFormContext<BudgetFormValues>();
  const [visits, visit_type, employees, team] = useWatch({ control, name: ["visits", "visit_type", "employees", "team"] });
  const trips = teamMonthlyTrips({ visits, visit_type, employees, team });
  const estimate = () =>
    setValue("transportation_cost", calculateEstimates(getValues()).transportation_cost, { shouldDirty: true, shouldValidate: true });

  return (
    <CreatorField
      hint={`${formatBudgetNumber(trips)} viajes en el mes × $ 52 de boleto.`}
      htmlFor="budget-transport"
      label="Transporte del mes"
    >
      <div className="flex gap-2">
        <CreatorAffixInput
          id="budget-transport"
          inputMode="decimal"
          min={0}
          prefix="$"
          type="number"
          wrapperClassName="flex-1"
          {...register("transportation_cost", { valueAsNumber: true })}
        />
        <button className={creatorOutlineButtonClass} onClick={estimate} type="button">
          <Calculator className="size-4" />
          Calcular
        </button>
      </div>
    </CreatorField>
  );
};
