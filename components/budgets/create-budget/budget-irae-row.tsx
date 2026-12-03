"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { Calculator } from "lucide-react";
import { toast } from "sonner";

import { formatBudgetMoney } from "@/components/budgets/create-budget/budget-summary-model";
import { CreatorAffixInput, creatorOutlineButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { applyIraeKeepingPrice, hasIrae, IRAE_DEFAULT_LABEL, IRAE_KEEP_PRICE_ERRORS } from "@/lib/budget-irae";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

const setOptions = { shouldDirty: true, shouldValidate: true } as const;
const rowClass = "flex flex-wrap items-center gap-3 rounded-xl bg-ops-canvas px-3.5 py-3 dark:bg-ops-surface-muted";

// El IRAE va con el precio: un % de lo facturado sin IVA que se suma al precio
// y deja la ganancia igual. Un presupuesto guardado antes lo tiene en null y
// ofrece calcularlo sacándolo de la ganancia, con el mismo precio.
export const BudgetIraeRow = () => {
  const { control, getValues, register, setValue } = useFormContext<BudgetFormValues>();
  const values = useWatch({ control });
  const totals = calculateBudgetTotals(values);

  const calculate = () => {
    const result = applyIraeKeepingPrice(getValues());
    if (!result.ok) {
      toast.error(IRAE_KEEP_PRICE_ERRORS[result.reason]);
      return;
    }
    setValue("irae_percent", result.values.irae_percent, setOptions);
    setValue("revenue_percent", result.values.revenue_percent, setOptions);
    setValue("products_revenue_percent", result.values.products_revenue_percent, setOptions);
    const products = result.productsPriceIncrease
      ? ` Con productos sube ${formatBudgetMoney(result.productsPriceIncrease)}: la ganancia de productos no lo cubre.`
      : "";
    toast.success(`IRAE de ${formatBudgetMoney(result.iraeAmount)} sacado de la ganancia. El precio no cambió.${products}`);
  };

  if (!hasIrae(values.irae_percent)) {
    return (
      <div className={rowClass}>
        <div className="min-w-[180px] flex-1">
          <p className="text-sm font-semibold text-ops-text">IRAE</p>
          <p className="text-[12.5px] text-ops-text-muted">
            Sin calcular: el presupuesto es de antes del IRAE y su precio no lo incluye. Calcularlo pone {IRAE_DEFAULT_LABEL} de lo
            facturado sin IVA y lo saca de la ganancia, sin cambiar el precio.
          </p>
        </div>
        <button className={creatorOutlineButtonClass} onClick={calculate} type="button">
          <Calculator className="size-4" />
          Calcular IRAE
        </button>
      </div>
    );
  }

  return (
    <div className={rowClass}>
      <div className="min-w-[180px] flex-1">
        <p className="text-sm font-semibold text-ops-text">IRAE</p>
        <p className="text-[12.5px] text-ops-text-muted">
          Impuesto a la renta sobre lo facturado sin IVA. Se suma al precio: la ganancia no cambia.
        </p>
      </div>
      <CreatorAffixInput
        aria-label="Porcentaje de IRAE"
        inputMode="decimal"
        max={50}
        min={0}
        step="0.01"
        suffix="%"
        type="number"
        wrapperClassName="w-[110px]"
        {...register("irae_percent", { setValueAs: (value) => (value === "" ? 0 : Number(value)) })}
      />
      <span className="w-[84px] text-right text-sm font-semibold tabular-nums text-ops-text">
        {formatBudgetMoney(totals.iraeAmountService)}
      </span>
    </div>
  );
};
