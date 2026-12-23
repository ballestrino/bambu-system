import * as z from "zod";

import { BUDGET_MARGIN_MODES, DEFAULT_MARGIN_MODE } from "@/lib/budget-margin";
import { areMarginThresholdsOrdered, DEFAULT_MARGIN_THRESHOLDS } from "@/lib/budget-margin-level";
import {
  BudgetProductItemSchema,
  BudgetTeamLineSchema,
  BudgetTransportItemSchema,
  MAX_PRODUCT_LINES,
  MAX_TEAM_LINES,
  MAX_TRANSPORT_LINES,
  VisitTypeEnum,
} from "@/schemas/budget-lines";

export { VisitTypeEnum };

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

// Sin fila en BudgetCostSettings (Configuración → Presupuestos), los
// presupuestos nuevos y el piso de costo usan estos. Hora nominal del Grupo 19,
// subgrupo 7 (recibos de noviembre 2026); se ajusta en enero y julio.
export const NOMINAL_HOUR_DEFAULT = 236.81;
// Licencia: 20 días pagos sin trabajar y la suplente que los cubre, en % de la
// mano de obra. Aparte de aguinaldo y salario vacacional.
export const LEAVE_DEFAULT_PERCENT = 7;
// Gastos generales de la empresa (contador, Biller, supervisión, deudas del
// BPS…): unos $ 27.000 al mes sobre unas 670 horas.
export const OVERHEAD_DEFAULT_PER_HOUR = 40;

// Un campo vacío no es 0: z.coerce lo convertiría en 0 sin avisar.
const settingNumber = (label: string) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.coerce.number({ error: `Completá ${label}` })
  );

export const BudgetCostSettingsSchema = z.object({
  nominalHour: settingNumber("la hora nominal").pipe(
    z.number().positive("La hora nominal tiene que ser mayor a 0").max(100000)
  ),
  leavePercent: settingNumber("la licencia").pipe(
    z.number().min(0, "No puede ser negativo").max(50, "La licencia no puede pasar de 50%")
  ),
  overheadPerHour: settingNumber("los gastos generales").pipe(z.number().min(0, "No puede ser negativo").max(100000)),
  // Cortes del aviso de margen bajo, en % de margen sobre precio.
  marginLowPercent: settingNumber("el corte de margen bajo").pipe(z.number().min(0).max(100, "Hasta 100%")),
  marginVeryLowPercent: settingNumber("el corte de margen muy bajo").pipe(z.number().min(0).max(100, "Hasta 100%")),
  marginCriticalPercent: settingNumber("el corte de margen crítico").pipe(z.number().min(0).max(100, "Hasta 100%")),
}).refine(areMarginThresholdsOrdered, {
  message: "Los cortes tienen que bajar: bajo > muy bajo > crítico",
  path: ["marginVeryLowPercent"],
});

export type BudgetCostSettingsValues = z.infer<typeof BudgetCostSettingsSchema>;

export const DEFAULT_BUDGET_COST_SETTINGS: BudgetCostSettingsValues = {
  nominalHour: NOMINAL_HOUR_DEFAULT,
  leavePercent: LEAVE_DEFAULT_PERCENT,
  overheadPerHour: OVERHEAD_DEFAULT_PER_HOUR,
  ...DEFAULT_MARGIN_THRESHOLDS,
};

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
  // Las demás líneas del equipo, con su rol y su tarifa.
  team: z.array(BudgetTeamLineSchema).max(MAX_TEAM_LINES).default([]),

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
  // Licencia en % de la mano de obra. null: presupuesto anterior, sin sumarla.
  leave_contribution: z.coerce.number().min(0).max(50, "La licencia no puede pasar de 50%").nullable().default(null),
  // Gastos generales en $ por hora del mes. null: presupuesto anterior.
  overhead_per_hour: z.coerce.number().min(0, "No puede ser negativo").nullable().default(null),

  // Extra costs
  transportation_cost: z.coerce.number().min(0),
  products_price: z.coerce.number().min(0),
  products_iva: z.coerce.number().min(0),
  extras: z.array(BudgetExtraSchema).max(MAX_BUDGET_EXTRAS).default([]),
  // null: sin líneas, vale el número suelto de arriba (lib/budget-lines.ts).
  transport_items: z.array(BudgetTransportItemSchema).max(MAX_TRANSPORT_LINES).nullable().default(null),
  product_items: z.array(BudgetProductItemSchema).max(MAX_PRODUCT_LINES).nullable().default(null),

  // Revenues
  products_revenue_percent: z.coerce.number().min(0),
  // Recargo sobre costo del servicio: el precio sale de este.
  revenue_percent: z.coerce.number().min(0),
  // Con qué se pide el precio en pantalla. Por margen, el recargo sale de él.
  margin_mode: z.enum(BUDGET_MARGIN_MODES).default(DEFAULT_MARGIN_MODE),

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
  nominal_hour: NOMINAL_HOUR_DEFAULT,
  nominal_salary: 0,
  employees: 1,
  team: [],

  incidence_contribution: 13.415,
  incidence_enabled: true,
  company_contribution: 12.625,
  company_enabled: true,
  personal_contribution: 18.1,
  personal_enabled: true,
  bse_contribution: BSE_DEFAULT_PERCENT,
  irae_percent: IRAE_DEFAULT_PERCENT,
  leave_contribution: LEAVE_DEFAULT_PERCENT,
  overhead_per_hour: OVERHEAD_DEFAULT_PER_HOUR,

  transportation_cost: 224.64,
  products_price: 756,
  products_iva: 0,
  extras: [],
  transport_items: null,
  product_items: null,
  products_revenue_percent: 0,
  revenue_percent: 45,
  margin_mode: DEFAULT_MARGIN_MODE,
  price: 7273.46,
  iva: 22, // Default IVA
  categoryIds: [],
};
