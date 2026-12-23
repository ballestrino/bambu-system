"use client";

import { Calculator } from "lucide-react";
import { useFormContext } from "react-hook-form";

import { CreatorField, creatorOutlineButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { ProductNumberInput } from "@/components/budgets/create-budget/products/product-number-input";
import { calculateEstimates } from "@/lib/budget-calculations";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

type ProductsAmountFieldProps = {
  invalid: boolean;
  onChange: (amount: number) => void;
  value: number;
};

// El costo de productos como un solo número, a mano o estimado por horas.
export const ProductsAmountField = ({ invalid, onChange, value }: ProductsAmountFieldProps) => {
  const { getValues } = useFormContext<BudgetFormValues>();

  return (
    <CreatorField
      error={invalid ? "Tiene que ser un monto de $ 0 o más" : undefined}
      hint={value > 0 ? "Del mes, sin IVA." : "En $ 0 el presupuesto queda con el servicio solo."}
      htmlFor="budget-products"
      label="Costo de productos"
    >
      <div className="flex gap-2">
        <ProductNumberInput
          aria-invalid={invalid}
          id="budget-products"
          onChange={onChange}
          prefix="$"
          value={value}
          wrapperClassName="flex-1"
        />
        <button
          className={creatorOutlineButtonClass}
          onClick={() => onChange(calculateEstimates(getValues()).products_price)}
          title="$ 175 cada 4 horas del mes"
          type="button"
        >
          <Calculator className="size-4" />
          Estimar por horas
        </button>
      </div>
    </CreatorField>
  );
};
