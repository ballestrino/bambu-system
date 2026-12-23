"use client";

import { useState } from "react";
import { Boxes, PenLine, Search } from "lucide-react";

import { formatBudgetDecimal, formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { creatorOutlineButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { CatalogPicker } from "@/components/budgets/create-budget/products/catalog-picker";
import type { useProductCatalog } from "@/components/products/hooks/use-product-catalog";
import { addProductLines, emptyProductLine, packageToLines, productToLine } from "@/lib/products/budget-items";
import type { ProductDto } from "@/lib/products/types";
import { cn } from "@/lib/utils";
import { MAX_PRODUCT_LINES, type BudgetProductItem } from "@/schemas/budget-lines";

type ProductsAddBarProps = {
  catalog: ReturnType<typeof useProductCatalog>;
  items: BudgetProductItem[];
  onAdd: (items: BudgetProductItem[]) => void;
  onAddByHand: (items: BudgetProductItem[]) => void;
};

const byCategory = (products: ProductDto[]) => {
  const groups = new Map<string, ProductDto[]>();
  products.forEach((product) => {
    const category = product.category || "Sin categoría";
    groups.set(category, [...(groups.get(category) ?? []), product]);
  });
  return [...groups];
};

// Sumar un paquete, un producto del catálogo o una línea a mano.
export const ProductsAddBar = ({ catalog, items, onAdd, onAddByHand }: ProductsAddBarProps) => {
  const [message, setMessage] = useState("");
  const packages = catalog.data?.packages ?? [];
  const products = catalog.data?.products ?? [];
  const looseQuantity = (id: string) => items.find((item) => item.product_id === id && !item.package_name)?.quantity;

  const add = (lines: BudgetProductItem[], done: string, commit = onAdd) => {
    const next = addProductLines(items, lines);
    setMessage(next ? done : `Un presupuesto lleva hasta ${MAX_PRODUCT_LINES} productos.`);
    if (next) commit(next);
  };
  const pickPackage = (id: string) => {
    const picked = packages.find((item) => item.id === id);
    if (!picked) return;
    const lines = packageToLines(picked);
    const repeated = items.some((item) => item.package_name === lines[0]?.package_name);
    if (!lines.length) setMessage(`${picked.name} no tiene productos.`);
    else add(lines, repeated ? `${picked.name} ya estaba: se sumaron las cantidades.` : `Se agregó ${picked.name}.`);
  };
  const pickProduct = (id: string) => {
    const picked = products.find((item) => item.id === id);
    if (picked) add([productToLine(picked)], `Se agregó ${picked.name}.`);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <CatalogPicker
          catalog={catalog}
          closeOnPick
          description="Entran todos sus productos, con sus cantidades."
          emptyMessage="Todavía no hay paquetes. Se arman en Productos."
          groups={[{
            options: packages.map((item) => ({
              detail: `${item.items.length} ${item.items.length === 1 ? "producto" : "productos"}${item.description ? ` · ${item.description}` : ""}`,
              id: item.id,
              price: `$ ${formatBudgetDecimal(item.netTotal)}`,
              title: item.name,
            })),
          }]}
          icon={<Boxes className="size-4" />}
          label="Agregar paquete"
          onPick={pickPackage}
          searchLabel="Buscar un paquete"
        />
        <CatalogPicker
          catalog={catalog}
          description="Podés elegir varios. Uno repetido suma una unidad."
          emptyMessage="Todavía no hay productos en el catálogo."
          groups={byCategory(products).map(([heading, group]) => ({
            heading,
            options: group.map((product) => {
              const quantity = looseQuantity(product.id);
              return {
                detail: product.presentation ?? "",
                id: product.id,
                inBudget: quantity ? `En la lista: ${formatBudgetNumber(quantity, 3)}` : undefined,
                price: `$ ${formatBudgetDecimal(product.netPrice)}`,
                title: product.name,
              };
            }),
          }))}
          icon={<Search className="size-4" />}
          label="Agregar producto"
          onPick={pickProduct}
          searchLabel="Buscar un producto"
        />
        <button
          className={cn(creatorOutlineButtonClass, "max-sm:flex-1")}
          onClick={() => add([emptyProductLine()], "", onAddByHand)}
          type="button"
        >
          <PenLine className="size-4" />
          Escribir a mano
        </button>
      </div>
      <p className="text-[12.5px] text-ops-text-muted empty:sr-only" role="status">{message}</p>
    </div>
  );
};
