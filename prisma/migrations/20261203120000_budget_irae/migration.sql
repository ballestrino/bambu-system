-- IRAE en % de lo facturado sin IVA (3 % desde el régimen general). NULL:
-- presupuesto guardado antes del IRAE, que se calcula a mano desde el editor.
ALTER TABLE "BudgetOption" ADD COLUMN "irae_percent" DOUBLE PRECISION;

-- El IRAE de una versión oficial. NULL: publicada sin IRAE.
ALTER TABLE "OfficialBudgetVersionOption" ADD COLUMN "iraePercent" DECIMAL(8,4);
