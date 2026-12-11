"use client";

import { BudgetCostSettingsProvider } from "@/components/budgets/common/budget-cost-settings-context";
import { BudgetEditor } from "@/components/budgets/edit-budget/budget-editor";
import type { ExistingBudget } from "@/components/budgets/interfaces/edit-buget";
import type { BudgetCostSettingsValues } from "@/schemas/BudgetSchema";

// La clave por slug vuelve a armar el editor cuando la dirección cambia.
export default function EditBudgetPageClient({
  budget,
  settings,
}: {
  budget: ExistingBudget;
  settings: BudgetCostSettingsValues;
}) {
  return (
    <BudgetCostSettingsProvider settings={settings}>
      <BudgetEditor budget={budget} key={budget.slug} />
    </BudgetCostSettingsProvider>
  );
}
