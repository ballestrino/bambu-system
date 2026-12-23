"use client";

import { useId } from "react";
import type { FieldError, FieldErrorsImpl, Merge } from "react-hook-form";
import { Trash2 } from "lucide-react";

import { formatBudgetDecimal } from "@/components/budgets/create-budget/budget-summary-model";
import { creatorInputClass } from "@/components/budgets/create-budget/creator-ui";
import { ProductNumberInput } from "@/components/budgets/create-budget/products/product-number-input";
import type { ProductLineField } from "@/components/budgets/create-budget/products/use-products-choice";
import { productLineTotal } from "@/lib/budget-lines";
import { cn } from "@/lib/utils";
import type { BudgetProductItem } from "@/schemas/budget-lines";

type ProductLineRowProps = {
  autoFocus: boolean;
  // El precio de hoy en el catálogo, si cambió.
  catalogPrice: number | null;
  errors?: Merge<FieldError, FieldErrorsImpl<BudgetProductItem>>;
  item: BudgetProductItem;
  onChange: (field: ProductLineField, value: string | number | null) => void;
  onRemove: () => void;
};

// Una línea de la lista. El nombre y la presentación se escriben solo en las
// líneas a mano; en las del catálogo son los que se copiaron.
export const ProductLineRow = ({ autoFocus, catalogPrice, errors, item, onChange, onRemove }: ProductLineRowProps) => {
  const id = useId();
  const byHand = !item.product_id;
  const label = [item.name, item.presentation].filter(Boolean).join(" ") || "producto sin nombre";
  const error = errors?.name?.message ?? errors?.presentation?.message ?? errors?.quantity?.message ?? errors?.unit_price?.message;

  return (
    <li className="flex flex-wrap items-center gap-2 py-2.5">
      {byHand ? (
        <div className="flex basis-full flex-wrap gap-2">
          <input
            aria-invalid={Boolean(errors?.name)}
            aria-label="Nombre del producto"
            autoFocus={autoFocus}
            className={cn(creatorInputClass, "flex-[2_1_180px]")}
            maxLength={120}
            onChange={(event) => onChange("name", event.currentTarget.value)}
            placeholder="Ej: bolsas de residuos"
            value={item.name}
          />
          <input
            aria-label="Presentación"
            className={cn(creatorInputClass, "flex-[1_1_120px]")}
            maxLength={80}
            onChange={(event) => onChange("presentation", event.currentTarget.value || null)}
            placeholder="Ej: paquete de 10"
            value={item.presentation ?? ""}
          />
        </div>
      ) : (
        <div className="min-w-0 basis-full @xl/products:flex-1 @xl/products:basis-0">
          <p className="text-sm font-semibold break-words text-ops-text">{item.name}</p>
          {item.presentation ? <p className="text-[12.5px] text-ops-text-muted">{item.presentation}</p> : null}
        </div>
      )}
      <div className="flex min-w-0 basis-full gap-2 @xl/products:basis-auto">
        <label className="sr-only" htmlFor={`${id}-quantity`}>{`Cantidad de ${label}`}</label>
        <ProductNumberInput
          aria-invalid={Boolean(errors?.quantity)}
          id={`${id}-quantity`}
          onChange={(quantity) => onChange("quantity", quantity)}
          prefix={<span className="text-[13px]">Cant.</span>}
          value={item.quantity}
          wrapperClassName="w-[112px] shrink-0"
        />
        <label className="sr-only" htmlFor={`${id}-price`}>{`Precio sin IVA de ${label}`}</label>
        <ProductNumberInput
          aria-invalid={Boolean(errors?.unit_price)}
          id={`${id}-price`}
          onChange={(price) => onChange("unit_price", price)}
          prefix="$"
          suffix="sin IVA"
          value={item.unit_price}
          wrapperClassName="flex-1 @xl/products:w-[176px] @xl/products:flex-none"
        />
      </div>
      <p className="min-w-[92px] flex-1 text-sm font-semibold tabular-nums text-ops-text @xl/products:flex-none @xl/products:text-right">
        <span className="font-normal text-ops-text-muted @xl/products:sr-only">Total </span>
        $ {formatBudgetDecimal(productLineTotal(item))}
      </p>
      <button
        aria-label={`Quitar ${label}`}
        className="ml-auto grid size-11 shrink-0 place-items-center rounded-[10px] border border-ops-border bg-ops-surface text-ops-text-muted hover:bg-ops-surface-muted hover:text-ops-text"
        onClick={onRemove}
        type="button"
      >
        <Trash2 className="size-4" />
      </button>
      {error ? <p className="basis-full text-[12.5px] text-red-700 dark:text-red-300">{error}</p> : null}
      {catalogPrice === null ? null : (
        <p className="flex basis-full flex-wrap items-center gap-x-1 text-[12.5px] text-ops-text-muted">
          El catálogo dice $ {formatBudgetDecimal(catalogPrice)} ·
          <button
            aria-label={`Actualizar el precio de ${label} a $ ${formatBudgetDecimal(catalogPrice)}`}
            className="h-11 rounded-md px-1.5 font-semibold text-ops-bamboo-strong hover:underline"
            onClick={() => onChange("unit_price", catalogPrice)}
            type="button"
          >
            Actualizar
          </button>
        </p>
      )}
    </li>
  );
};
