-- Con qué se calculó el precio de cada opción. Las guardadas hasta hoy se
-- calcularon por recargo sobre costo (revenue_percent).
CREATE TYPE "BudgetMarginMode" AS ENUM ('price_margin', 'cost_markup');
ALTER TABLE "BudgetOption" ADD COLUMN "margin_mode" "BudgetMarginMode" NOT NULL DEFAULT 'cost_markup';

-- Margen sobre precio y recargo sobre costo, en %. Los completa
-- scripts/backfill-budget-margins.ts con el precio y los costos guardados;
-- ningún precio cambia.
ALTER TABLE "BudgetOption" ADD COLUMN "price_margin" DOUBLE PRECISION;
ALTER TABLE "BudgetOption" ADD COLUMN "cost_markup" DOUBLE PRECISION;

-- Cortes del aviso de margen bajo.
ALTER TABLE "BudgetCostSettings" ADD COLUMN "marginLowPercent" DECIMAL(6,2) NOT NULL DEFAULT 20;
ALTER TABLE "BudgetCostSettings" ADD COLUMN "marginVeryLowPercent" DECIMAL(6,2) NOT NULL DEFAULT 15;
ALTER TABLE "BudgetCostSettings" ADD COLUMN "marginCriticalPercent" DECIMAL(6,2) NOT NULL DEFAULT 10;
