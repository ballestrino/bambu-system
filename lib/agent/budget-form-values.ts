import { readBudgetExtras } from "@/lib/budget-extras";
import { readProductItems, readTransportItems } from "@/lib/budget-lines";
import { readBudgetTeam } from "@/lib/budget-team";
import { DEFAULT_MARGIN_MODE, readMarginMode } from "@/lib/budget-margin";
import { defaultBudgetValues, type BudgetFormValues } from "@/schemas/BudgetSchema";

// Una opción guardada como la ve el formulario. Puro.
export type BudgetOptionRow = Omit<BudgetFormValues,
  | "name" | "description" | "categoryIds" | "incidence_enabled" | "company_enabled" | "personal_enabled"
  | "extras" | "team" | "transport_items" | "product_items" | "bse_contribution" | "irae_percent" | "leave_contribution" | "overhead_per_hour" | "margin_mode"
> & {
  has_products: boolean; extras?: unknown; team?: unknown; transport_items?: unknown; product_items?: unknown;
  margin_mode?: string | null;
} & Partial<Record<
  "bse_contribution" | "irae_percent" | "leave_contribution" | "overhead_per_hour", number | null
>>;

type BudgetRow = {
  name: string;
  description: string | null;
  budgetOptions: BudgetOptionRow[];
  budgetCategory?: { id: string }[];
};

// calculateBudgetTotals toma un IVA 0 como 22 (`Number(iva) || 22`). El agente
// parte siempre del IVA que de verdad usa el cálculo, así sus insumos, sus
// totales y lo que propone guardar dicen lo mismo.
export const withEffectiveIva = (values: BudgetFormValues): BudgetFormValues =>
  Number(values.iva) > 0 ? values : { ...values, iva: defaultBudgetValues.iva };

// Igual que el formulario de edición: la opción con productos si existe, y un
// aporte guardado en 0 es un aporte deshabilitado. El IVA, el efectivo.
export const budgetOptionToFormValues = (budget: BudgetRow): BudgetFormValues => {
  const option =
    budget.budgetOptions.find((item) => item.has_products) ?? budget.budgetOptions[0];
  const base = option ?? defaultBudgetValues;
  return withEffectiveIva({
    ...defaultBudgetValues,
    visits: base.visits, visit_type: base.visit_type, hours_per_visit: base.hours_per_visit,
    nominal_hour: base.nominal_hour, nominal_salary: base.nominal_salary, employees: base.employees,
    incidence_contribution: base.incidence_contribution, company_contribution: base.company_contribution,
    personal_contribution: base.personal_contribution,
    // Una opción guardada sin BSE queda sin BSE (null), no con el 5% por defecto.
    bse_contribution: option ? option.bse_contribution ?? null : defaultBudgetValues.bse_contribution,
    // Ni IRAE: su precio no lo incluye.
    irae_percent: option ? option.irae_percent ?? null : defaultBudgetValues.irae_percent,
    leave_contribution: option ? option.leave_contribution ?? null : defaultBudgetValues.leave_contribution, // ni licencia
    overhead_per_hour: option ? option.overhead_per_hour ?? null : defaultBudgetValues.overhead_per_hour,
    transportation_cost: base.transportation_cost, products_price: base.products_price,
    products_iva: base.products_iva, products_revenue_percent: base.products_revenue_percent,
    extras: readBudgetExtras(base.extras), // el JSON guardado, leído sin confiar en su forma
    team: readBudgetTeam(base.team), transport_items: readTransportItems(base.transport_items),
    product_items: readProductItems(base.product_items),
    revenue_percent: base.revenue_percent, price: base.price, iva: base.iva,
    // Una opción guardada antes de elegir se calculó por recargo sobre costo.
    margin_mode: option ? readMarginMode(option.margin_mode) : DEFAULT_MARGIN_MODE,
    name: budget.name,
    description: budget.description ?? undefined,
    categoryIds: budget.budgetCategory?.map((category) => category.id) ?? [],
    incidence_enabled: Number(base.incidence_contribution) > 0,
    company_enabled: Number(base.company_contribution) > 0,
    personal_enabled: Number(base.personal_contribution) > 0,
  });
};

