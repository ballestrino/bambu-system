"use client";

import { useState } from "react";

import { formatBudgetDecimal } from "@/components/budgets/create-budget/budget-summary-model";
import { ProductLineRow } from "@/components/budgets/create-budget/products/product-line-row";
import { ProductsAddBar } from "@/components/budgets/create-budget/products/products-add-bar";
import type { ProductLineField, ProductsChoiceState } from "@/components/budgets/create-budget/products/use-products-choice";
import { useProductCatalog } from "@/components/products/hooks/use-product-catalog";
import { productsCostOf } from "@/lib/budget-lines";
import { catalogPriceChange, groupProductLines, removePackageLines, removeProductLine, updateProductLine } from "@/lib/products/budget-items";
import type { BudgetProductItem } from "@/schemas/budget-lines";

type ProductsListFieldProps = {
  errors: ProductsChoiceState["itemErrors"];
  items: BudgetProductItem[];
  onChange: (items: BudgetProductItem[], edited?: { field: ProductLineField; index: number }) => void;
};

// La lista de productos del mes, agrupada por paquete.
export const ProductsListField = ({ errors, items, onChange }: ProductsListFieldProps) => {
  const catalog = useProductCatalog();
  // La línea a mano recién agregada, para escribir el nombre de una.
  const [newLine, setNewLine] = useState<number | null>(null);
  const groups = groupProductLines(items);
  const hasPackages = groups.some((group) => group.packageName);

  return (
    <div className="@container/products flex flex-col gap-3">
      {groups.map(({ lines, packageName, total }) => (
        <div
          aria-label={packageName ?? "Productos sueltos"}
          className="rounded-xl border border-ops-border px-3"
          key={packageName ?? ""}
          role="group"
        >
          {hasPackages ? (
            <div className="flex min-h-11 flex-wrap items-center gap-x-3 border-b border-ops-border py-1">
              <p className="min-w-0 flex-1 text-[13px] font-semibold break-words text-ops-text">
                {packageName ?? "Productos sueltos"}
                <span className="font-normal tabular-nums text-ops-text-muted"> · $ {formatBudgetDecimal(total)}</span>
              </p>
              {packageName ? (
                <button
                  aria-label={`Quitar el paquete ${packageName}`}
                  className="h-11 rounded-[10px] px-2 text-[13px] font-semibold text-ops-text-muted hover:text-ops-text hover:underline"
                  onClick={() => onChange(removePackageLines(items, packageName))}
                  type="button"
                >
                  Quitar paquete
                </button>
              ) : null}
            </div>
          ) : null}
          <ul className="divide-y divide-ops-border">
            {lines.map(({ index, item }) => (
              <ProductLineRow
                autoFocus={newLine === index}
                catalogPrice={catalogPriceChange(item, catalog.data?.products)}
                errors={errors?.[index]}
                item={item}
                key={index}
                onChange={(field, value) => onChange(updateProductLine(items, index, { [field]: value }), { field, index })}
                onRemove={() => {
                  setNewLine(null);
                  onChange(removeProductLine(items, index));
                }}
              />
            ))}
          </ul>
        </div>
      ))}
      {items.length ? null : (
        <p className="rounded-xl border border-dashed border-ops-border p-3.5 text-[13px] text-ops-text-muted">
          La lista está vacía: agregá un paquete o un producto. Mientras tanto, el presupuesto queda con el servicio solo.
        </p>
      )}
      <ProductsAddBar
        catalog={catalog}
        items={items}
        onAdd={onChange}
        onAddByHand={(next) => {
          setNewLine(next.length - 1);
          onChange(next);
        }}
      />
      {items.length ? (
        <p className="flex items-baseline justify-between gap-3 text-sm font-semibold text-ops-text">
          <span>Total del mes, sin IVA</span>
          <span className="tabular-nums">$ {formatBudgetDecimal(productsCostOf({ product_items: items }))}</span>
        </p>
      ) : null}
    </div>
  );
};
