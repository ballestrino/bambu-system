-- Licencia en % de la mano de obra y gastos generales en $ por hora. NULL:
-- presupuesto guardado antes, su precio no los incluye y no se toca.
ALTER TABLE "BudgetOption" ADD COLUMN "leave_contribution" DOUBLE PRECISION;
ALTER TABLE "BudgetOption" ADD COLUMN "overhead_per_hour" DOUBLE PRECISION;

-- Valores por defecto de los presupuestos nuevos y del piso de costo.
CREATE TABLE "BudgetCostSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "nominalHour" DECIMAL(14,2) NOT NULL,
    "leavePercent" DECIMAL(8,4) NOT NULL,
    "overheadPerHour" DECIMAL(14,2) NOT NULL,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BudgetCostSettings_pkey" PRIMARY KEY ("id")
);
