"use client";

import { Archive } from "lucide-react";

import { OpsSearchInput } from "@/components/ops/shared/ops-search-input";
import { opsFilterControlClass } from "@/components/ops/shared/ops-filter-controls";
import { ALL_CATEGORIES, listCategories, type ProductFilters } from "@/components/products/product-list-model";
import { outlineButton } from "@/components/products/product-ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ProductDto } from "@/lib/products/types";
import { cn } from "@/lib/utils";

export const ProductsToolbar = ({
  archivedCount,
  filters,
  onChange,
  products,
}: {
  archivedCount: number;
  filters: ProductFilters;
  onChange: (values: Partial<ProductFilters>) => void;
  products: ProductDto[];
}) => (
  <div className="flex flex-wrap items-center gap-2.5 border-b border-ops-border p-3.5 md:p-4">
    <OpsSearchInput
      aria-label="Buscar productos"
      className="min-w-[220px] flex-[2]"
      onChange={(query) => onChange({ query })}
      placeholder="Buscar por nombre, presentación o proveedor"
      value={filters.query}
    />
    <Select onValueChange={(category) => onChange({ category })} value={filters.category}>
      <SelectTrigger aria-label="Categoría" className={cn(opsFilterControlClass, "min-w-[180px] flex-1 sm:max-w-[260px]")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem className="min-h-11 sm:min-h-9" value={ALL_CATEGORIES}>Todas las categorías</SelectItem>
        {listCategories(products).map(({ count, label, value }) => (
          <SelectItem className="min-h-11 sm:min-h-9" key={value} value={value}>
            {label} ({count})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
    {archivedCount || filters.archived ? (
      <button
        aria-pressed={filters.archived}
        className={cn(outlineButton, filters.archived && "border-ops-bamboo/35 bg-ops-bamboo-soft text-ops-bamboo-strong")}
        onClick={() => onChange({ archived: !filters.archived, category: ALL_CATEGORIES })}
        type="button"
      >
        <Archive className="size-4" />
        Archivados ({archivedCount})
      </button>
    ) : null}
  </div>
);
