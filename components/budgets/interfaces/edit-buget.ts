export interface BudgetOption {
    has_products: boolean;
    visits: number;
    visit_type: "days" | "week" | "month";
    hours_per_visit: number;
    nominal_hour: number;
    nominal_salary: number;
    employees: number;
    // JSON guardado: se leen con lib/budget-team.ts y lib/budget-lines.ts.
    team?: unknown;
    transport_items?: unknown;
    product_items?: unknown;
    incidence_contribution: number;
    company_contribution: number;
    personal_contribution: number;
    // null: presupuesto anterior al BSE.
    bse_contribution?: number | null;
    // null: presupuesto anterior al IRAE (su precio no lo incluye).
    irae_percent?: number | null;
    // null: presupuesto anterior a la licencia y los gastos generales.
    leave_contribution?: number | null;
    overhead_per_hour?: number | null;
    transportation_cost: number;
    products_price: number;
    products_iva: number;
    // JSON guardado: se lee con readBudgetExtras.
    extras?: unknown;
    products_revenue_percent: number;
    revenue_percent: number;
    // Las opciones de antes son cost_markup.
    margin_mode?: "price_margin" | "cost_markup";
    price: number;
    iva: number;
}

export interface ExistingBudget {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    budgetOptions: BudgetOption[];
    budgetCategory: { id: string; name: string }[];
    officialBudget?: { id: string; status: string; currentVersion: number } | null;
    updatedAt?: Date;
}