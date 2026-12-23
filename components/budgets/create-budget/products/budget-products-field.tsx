"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { Package } from "lucide-react";

import { formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { CreatorSegmented, CreatorSwitch } from "@/components/budgets/create-budget/creator-ui";
import { ProductsAmountField } from "@/components/budgets/create-budget/products/products-amount-field";
import { chooseProductsWay } from "@/components/budgets/create-budget/products/products-choice";
import { ProductsListField } from "@/components/budgets/create-budget/products/products-list-field";
import { useProductsChoice } from "@/components/budgets/create-budget/products/use-products-choice";
import { PRODUCT_MARGIN_PCT } from "@/lib/budget-calculations";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Los productos del mes, por monto o por lista. Apagarlos o cambiar de forma no
// pierde lo cargado mientras el formulario está abierto.
export const BudgetProductsField = () => {
  const { control, setValue } = useFormContext<BudgetFormValues>();
  const productMargin = Number(useWatch({ control, name: "products_revenue_percent" }));
  const { apply, choice, itemErrors, priceError } = useProductsChoice();

  return (
    <div className="overflow-hidden rounded-xl border border-ops-border">
      <div className="flex items-center gap-3 bg-ops-canvas p-3.5 dark:bg-ops-surface-muted">
        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ops-surface text-ops-bamboo-strong">
          <Package className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ops-text">Incluye productos</p>
          <p className="text-[12.5px] text-ops-text-muted">Se arma una segunda opción con productos para comparar con el servicio solo.</p>
        </div>
        <CreatorSwitch aria-label="Incluye productos" checked={choice.on} onCheckedChange={(on) => apply({ ...choice, on })} />
      </div>
      {choice.on ? (
        <div className="flex flex-col gap-4 border-t border-ops-border p-3.5">
          <CreatorSegmented
            className="max-sm:w-full"
            label="Cómo cargar los productos"
            onChange={(way) => apply(chooseProductsWay(choice, way))}
            options={[
              { label: "Lista de productos", value: "list" },
              { label: "Un monto", value: "amount" },
            ]}
            value={choice.way}
          />
          {choice.way === "list" ? (
            <ProductsListField
              errors={itemErrors}
              items={choice.items}
              onChange={(items, edited) => apply({ ...choice, items }, edited)}
            />
          ) : (
            <ProductsAmountField
              invalid={Boolean(priceError)}
              onChange={(amount) => apply({ ...choice, amount })}
              value={choice.amount ?? 0}
            />
          )}
          <div className="flex min-h-11 items-center gap-3 border-t border-ops-border pt-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ops-text">Ganancia sobre productos</p>
              <p className="text-[12.5px] text-ops-text-muted">
                {productMargin > 0 ? `${formatBudgetNumber(productMargin)}% sobre el costo` : "Apagada: se cobran al costo"}
              </p>
            </div>
            <CreatorSwitch
              aria-label="Ganancia sobre productos"
              checked={productMargin > 0}
              onCheckedChange={(checked) =>
                setValue("products_revenue_percent", checked ? PRODUCT_MARGIN_PCT : 0, { shouldDirty: true, shouldValidate: true })
              }
            />
          </div>
        </div>
      ) : null}
    </div>
  );
};
