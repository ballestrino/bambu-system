import { BudgetCreator } from "@/components/budgets/create-budget/budget-creator";
import { getBudgetCostSettings } from "@/data/budget-cost-settings";

// La hora nominal, la licencia y los gastos generales de un presupuesto nuevo
// salen de Configuración → Presupuestos.
export default async function CreateBudgetPage() {
  const settings = await getBudgetCostSettings();
  return <BudgetCreator settings={settings} />;
}
