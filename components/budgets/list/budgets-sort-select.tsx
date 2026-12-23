"use client";

import { ArrowDownUp } from "lucide-react";

import type { BudgetListSort } from "@/components/budgets/interfaces/budget-filters";

const OPTIONS: { label: string; value: BudgetListSort }[] = [
  { label: "Más recientes", value: "updated" },
  { label: "Margen sobre precio: menor primero", value: "price_margin_asc" },
  { label: "Margen sobre precio: mayor primero", value: "price_margin_desc" },
  { label: "Recargo sobre costo: menor primero", value: "cost_markup_asc" },
  { label: "Recargo sobre costo: mayor primero", value: "cost_markup_desc" },
];

// Ordenar la lista por actualización o por cualquiera de los dos porcentajes
// de la columna "Ganancia". Vive en la URL como los filtros.
export const BudgetsSortSelect = ({
  params,
  updateParams,
}: {
  params: URLSearchParams;
  updateParams: (change: (next: URLSearchParams) => void) => void;
}) => {
  const current = params.get("sort") ?? "updated";

  return (
    <label className="relative inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] border border-ops-border bg-ops-surface pr-1 pl-3 text-[13px] text-ops-text">
      <ArrowDownUp aria-hidden className="size-4 text-ops-text-muted" />
      <span className="sr-only">Ordenar</span>
      <select
        className="h-full max-w-[230px] cursor-pointer bg-transparent pr-2 font-medium outline-none"
        onChange={(event) =>
          updateParams((next) => (event.target.value === "updated" ? next.delete("sort") : next.set("sort", event.target.value)))
        }
        value={OPTIONS.some((option) => option.value === current) ? current : "updated"}
      >
        {OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
};
