import type { BudgetRowMargin } from "@/components/budgets/list/budget-list-model";
import { MARGIN_LEVEL_DOT, MARGIN_LEVEL_TEXT } from "@/components/budgets/common/budget-margin-warning";
import { MARGIN_LEVEL_LABELS } from "@/lib/budget-margin-level";
import { cn } from "@/lib/utils";

const levelText = (margin: BudgetRowMargin) => (margin.level === "ok" ? "text-ops-bamboo-strong" : MARGIN_LEVEL_TEXT[margin.level]);

// La columna "Ganancia": el margen sobre precio pintado del nivel (con el
// nombre del nivel para no depender del color), el recargo sobre costo abajo
// y, si hay, el margen de la opción con productos con su propio color.
export const BudgetMarginCell = ({
  align = "right",
  margin,
  productsMargin,
}: {
  align?: "left" | "right";
  margin: BudgetRowMargin | null;
  productsMargin: BudgetRowMargin | null;
}) => {
  if (!margin) return <span className="text-ops-text-muted">—</span>;

  return (
    <span className={cn("flex flex-col gap-0.5", align === "right" ? "items-end text-right" : "items-start")} title={margin.title}>
      <span className={cn("inline-flex items-center gap-1.5 text-[14px] font-semibold tabular-nums", levelText(margin))}>
        {margin.level !== "ok" ? <span aria-hidden className={cn("size-[7px] rounded-full", MARGIN_LEVEL_DOT[margin.level])} /> : null}
        {margin.priceMargin}
        <span className="text-[11.5px] font-normal text-ops-text-muted">del precio</span>
      </span>
      {margin.costMarkup ? (
        <span className="text-[12px] tabular-nums text-ops-text-muted">{margin.costMarkup} sobre el costo</span>
      ) : null}
      {margin.level !== "ok" ? (
        <span className={cn("text-[11.5px] font-semibold", MARGIN_LEVEL_TEXT[margin.level])}>{MARGIN_LEVEL_LABELS[margin.level]}</span>
      ) : null}
      {productsMargin ? (
        <span className={cn("text-[12px] tabular-nums", levelText(productsMargin))} title={productsMargin.title}>
          con productos {productsMargin.priceMargin}
          {productsMargin.level !== "ok" ? ` · ${MARGIN_LEVEL_LABELS[productsMargin.level].toLowerCase()}` : ""}
        </span>
      ) : null}
    </span>
  );
};
