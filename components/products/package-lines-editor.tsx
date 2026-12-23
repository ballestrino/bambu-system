"use client";

import { X } from "lucide-react";

import { opsFormControlClass } from "@/components/ops/shared/ops-form-dialog";
import { formatPrice, productTitle } from "@/components/products/product-format";
import { iconButton } from "@/components/products/product-ui";
import { Input } from "@/components/ui/input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { packageTotals, parseQuantity } from "@/lib/products/product-price";
import type { ProductDto } from "@/lib/products/types";

export type PackageLineDraft = { product: ProductDto; quantity: string };

export const PackageLinesEditor = ({
  lines,
  onChange,
  products,
}: {
  lines: PackageLineDraft[];
  onChange: (lines: PackageLineDraft[]) => void;
  products: ProductDto[];
}) => {
  const used = new Set(lines.map((line) => line.product.id));
  const options = products
    .filter((product) => !used.has(product.id))
    .map((product) => ({
      keywords: [product.category ?? ""],
      label: `${productTitle(product)} · ${formatPrice(product.netPrice)}`,
      value: product.id,
    }));
  const totals = packageTotals(lines.map((line) => ({ product: line.product, quantity: parseQuantity(line.quantity) ?? 0 })));

  const add = (productId: string) => {
    const product = products.find((item) => item.id === productId);
    if (product) onChange([...lines, { product, quantity: "1" }]);
  };

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-[13px] font-semibold text-ops-text">Productos</legend>
      {lines.length ? (
        <ul className="flex flex-col rounded-[var(--ops-radius-row)] border border-ops-border">
          {lines.map((line, index) => {
            const quantity = parseQuantity(line.quantity);
            const title = productTitle(line.product);

            return (
              <li className="flex items-center gap-2 border-t border-ops-border py-2 pr-1 pl-3 first:border-t-0" key={line.product.id}>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium break-words text-ops-text">{line.product.name}</p>
                  <p className="text-[12.5px] text-ops-text-muted">
                    {[line.product.presentation, `${formatPrice(line.product.netPrice)} c/u`].filter(Boolean).join(" · ")}
                  </p>
                  {line.product.archived ? <p className="text-[12.5px] text-ops-text-muted">Archivado</p> : null}
                </div>
                <Input
                  aria-invalid={!quantity}
                  aria-label={`Cantidad de ${title}`}
                  autoComplete="off"
                  className={`${opsFormControlClass} w-[4.5rem] shrink-0 text-right tabular-nums`}
                  inputMode="decimal"
                  onChange={(event) =>
                    onChange(lines.map((item, at) => (at === index ? { ...item, quantity: event.target.value } : item)))
                  }
                  value={line.quantity}
                />
                <span className="hidden w-24 shrink-0 text-right text-[13px] tabular-nums text-ops-text sm:block">
                  {quantity ? formatPrice(packageTotals([{ product: line.product, quantity }]).net) : "–"}
                </span>
                <button
                  aria-label={`Sacar ${title}`}
                  className={iconButton}
                  onClick={() => onChange(lines.filter((_, at) => at !== index))}
                  type="button"
                >
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <SearchableSelect
        aria-label="Agregar producto"
        className="h-11 rounded-[var(--ops-radius-control)] border-ops-border bg-ops-surface text-ops-text"
        disabled={!options.length}
        emptyMessage="Ningún producto coincide."
        onValueChange={add}
        options={options}
        placeholder={options.length ? "Agregar un producto" : "No quedan productos para agregar"}
        searchPlaceholder="Buscar producto"
        value=""
      />
      <p aria-live="polite" className="flex flex-wrap justify-between gap-x-4 text-sm text-ops-text">
        <span className="font-semibold tabular-nums">Total {formatPrice(totals.net)} sin IVA</span>
        <span className="tabular-nums text-ops-text-muted">{formatPrice(totals.gross)} con IVA</span>
      </p>
    </fieldset>
  );
};
