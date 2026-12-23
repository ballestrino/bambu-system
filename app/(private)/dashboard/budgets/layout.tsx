import { BudgetCostSettingsProvider } from "@/components/budgets/common/budget-cost-settings-context";
import { getBudgetCostSettings } from "@/data/budget-cost-settings";

// Configuración → Presupuestos para todas las páginas de presupuestos: la
// lista y el detalle usan los cortes del aviso de margen bajo.
export default async function Layout({ children }: { children: React.ReactNode }) {
    const settings = await getBudgetCostSettings();
    return <BudgetCostSettingsProvider settings={settings}>{children}</BudgetCostSettingsProvider>;
}
