import "server-only";

import { db } from "@/lib/db";
import { DEFAULT_BUDGET_COST_SETTINGS, type BudgetCostSettingsValues } from "@/schemas/BudgetSchema";

// Los valores de Configuración → Presupuestos. Sin fila (nunca se guardaron),
// los de BudgetSchema. Lo leen el Generador, el editor, la lista, los oficiales
// y el agente.
export const getBudgetCostSettings = async (): Promise<BudgetCostSettingsValues> => {
  const row = await db.budgetCostSettings.findUnique({ where: { id: "default" } });
  if (!row) return DEFAULT_BUDGET_COST_SETTINGS;
  return {
    nominalHour: Number(row.nominalHour),
    leavePercent: Number(row.leavePercent),
    overheadPerHour: Number(row.overheadPerHour),
    marginLowPercent: Number(row.marginLowPercent),
    marginVeryLowPercent: Number(row.marginVeryLowPercent),
    marginCriticalPercent: Number(row.marginCriticalPercent),
  };
};
