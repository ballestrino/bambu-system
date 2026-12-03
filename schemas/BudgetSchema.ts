import * as z from "zod";

export const VisitTypeEnum = z.enum(["days", "week", "month"]);

// Un costo puntual del mes con nombre propio (un camión cisterna, un permiso).
// Se suma al costo del servicio y lleva su misma ganancia.
export const BudgetExtraSchema = z.object({
  name: z.string().trim().min(1, "Poné un nombre al extra").max(80),
  amount: z.coerce.number().min(0, "El monto no puede ser negativo"),
});

export type BudgetExtra = z.infer<typeof BudgetExtraSchema>;

export const MAX_BUDGET_EXTRAS = 30;

// El BSE que llevan los presupuestos nuevos y el que pone "Calcular BSE".
export const BSE_DEFAULT_PERCENT = 5.2;

// El IRAE que llevan los presupuestos nuevos y el que pone "Calcular IRAE":
// Bambú paga el 3 % de lo que factura sin IVA desde el régimen general.
export const IRAE_DEFAULT_PERCENT = 3;

export const BudgetSchema = z.object({
  // Info
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  categoryIds: z.array(z.string()).optional(),
  visits: z.coerce.number().min(0, "Must be positive"),
  visit_type: VisitTypeEnum,
  hours_per_visit: z.coerce.number().min(0),
  nominal_hour: z.coerce.number().min(0),
  nominal_salary: z.coerce.number().min(0),
  employees: z.coerce.number().min(1, "At least 1 employee"),

  // Contributions
  incidence_contribution: z.coerce.number().min(0),
  incidence_enabled: z.boolean().default(true),
  company_contribution: z.coerce.number().min(0),
  company_enabled: z.boolean().default(true),
  personal_contribution: z.coerce.number().min(0),
  personal_enabled: z.boolean().default(true),
  // BSE en % del sueldo nominal. null: presupuesto anterior al BSE, sin calcular.
  bse_contribution: z.coerce.number().min(0).nullable().default(null),
  // IRAE en % de lo facturado sin IVA, se suma al precio. null: presupuesto
  // anterior al IRAE, sin calcular.
  irae_percent: z.coerce.number().min(0).max(50, "El IRAE no puede pasar de 50%").nullable().default(null),

  // Extra costs
  transportation_cost: z.coerce.number().min(0),
  products_price: z.coerce.number().min(0),
  products_iva: z.coerce.number().min(0),
  extras: z.array(BudgetExtraSchema).max(MAX_BUDGET_EXTRAS).default([]),

  // Revenues
  products_revenue_percent: z.coerce.number().min(0),
  revenue_percent: z.coerce.number().min(0),

  // Price
  price: z.coerce.number().min(0),
  iva: z.coerce.number().min(0),
});

export type BudgetFormValues = z.infer<typeof BudgetSchema>;

export const BudgetIdSchema = z.string().cuid({ message: "Presupuesto inválido" });

// The same shape slugifyBudgetName produces.
export const BudgetSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "La URL solo puede tener minúsculas, números y guiones",
  });

export const defaultBudgetValues: BudgetFormValues = {
  name: "",
  visits: 1,
  visit_type: "week",
  hours_per_visit: 4,
  nominal_hour: 220,
  nominal_salary: 0,
  employees: 1,
  
  incidence_contribution: 13.415,
  incidence_enabled: true,
  company_contribution: 12.625,
  company_enabled: true,
  personal_contribution: 18.1,
  personal_enabled: true,
  bse_contribution: BSE_DEFAULT_PERCENT,
  irae_percent: IRAE_DEFAULT_PERCENT,

  transportation_cost: 224.64,
  products_price: 756,
  products_iva: 0,
  extras: [],
  products_revenue_percent: 0,
  revenue_percent: 45,
  price: 7273.46,
  iva: 22, // Default IVA
  categoryIds: [],
};
