"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import {
  ALL_CATEGORIES,
  emptyProductFilters,
  filterProducts,
} from "@/components/products/product-list-model";
import type { ProductRowHandlers } from "@/components/products/product-row-actions";
import { outlineButton, StateMessage } from "@/components/products/product-ui";
import { ProductsCards } from "@/components/products/products-cards";
import { ProductsTable } from "@/components/products/products-table";
import { ProductsToolbar } from "@/components/products/products-toolbar";
import type { ProductCatalog } from "@/lib/products/types";

const count = (total: number) => `${total} ${total === 1 ? "producto" : "productos"}`;

export const ProductsView = ({
  catalog,
  onCreate,
  ...handlers
}: ProductRowHandlers & { catalog: ProductCatalog; onCreate: () => void }) => {
  const [filters, setFilters] = useState(emptyProductFilters);
  const archived = catalog.archivedProducts ?? [];
  const source = filters.archived ? archived : catalog.products;
  // Al editar o archivar el último de una categoría, su filtro deja de existir.
  const category =
    filters.category === ALL_CATEGORIES || filterProducts(source, { category: filters.category, query: "" }).length
      ? filters.category
      : ALL_CATEGORIES;
  const visible = filterProducts(source, { category, query: filters.query });
  const hasFilters = category !== ALL_CATEGORIES || filters.query.trim() !== "";

  return (
    <section className="flex flex-col rounded-[var(--ops-radius-panel)] border border-ops-border bg-ops-surface">
      <ProductsToolbar
        archivedCount={archived.length}
        filters={{ ...filters, category }}
        onChange={(values) => setFilters((current) => ({ ...current, ...values }))}
        products={source}
      />
      {visible.length ? (
        <>
          <div className="hidden @4xl/products:block">
            <ProductsTable products={visible} {...handlers} />
          </div>
          <div className="@4xl/products:hidden">
            <ProductsCards products={visible} {...handlers} />
          </div>
        </>
      ) : hasFilters ? (
        <StateMessage
          action={
            <button
              className={outlineButton}
              onClick={() => setFilters((current) => ({ ...emptyProductFilters, archived: current.archived }))}
              type="button"
            >
              Limpiar filtros
            </button>
          }
          description="Probá con otra búsqueda o con otra categoría."
          title="Ningún producto coincide"
        />
      ) : filters.archived ? (
        <StateMessage
          action={
            <button className={outlineButton} onClick={() => setFilters(emptyProductFilters)} type="button">
              Ver el catálogo
            </button>
          }
          description="Los que archives aparecen acá y los podés restaurar."
          title="No hay productos archivados"
        />
      ) : (
        <StateMessage
          action={
            <button className={outlineButton} onClick={onCreate} type="button">
              <Plus className="size-4" />
              Nuevo producto
            </button>
          }
          description="Agregá los que usás y después los elegís en los presupuestos."
          title="Todavía no hay productos"
        />
      )}
      <div className="flex flex-col gap-1 border-t border-ops-border px-4 py-3 text-[13px] text-ops-text-muted md:flex-row md:justify-between md:gap-4">
        <span aria-live="polite">{hasFilters ? `${visible.length} de ${count(source.length)}` : count(source.length)}</span>
        {source.some((product) => product.isDefault) ? (
          <span>Los bidones de 5 L de Prolimpio incluyen $ 40 (con IVA) del envase retornable.</span>
        ) : null}
      </div>
    </section>
  );
};
