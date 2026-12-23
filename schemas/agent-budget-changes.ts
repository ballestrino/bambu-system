import { z } from "zod";

import { budgetLineChangesShape } from "@/schemas/agent-budget-lines";
import { BSE_DEFAULT_PERCENT, IRAE_DEFAULT_PERCENT, MAX_BUDGET_EXTRAS } from "@/schemas/BudgetSchema";

// Los cambios de presupuesto que piden las tools del agente (calcular,
// comparar, proponer). Como el resto de las entradas de las tools: cada campo
// obligatorio y nullable, null es "sin cambio".
export const budgetChangesSchema = z.object({
  visits: z.number().int().min(0).nullable().describe(`Visitas por período`),
  visit_type: z
    .enum(["days", "week", "month"])
    .nullable()
    .describe(`days: puntuales; week: por semana (x4,32 al mes); month: por mes`),
  hours_per_visit: z.number().min(0).nullable().describe(`Horas por visita`),
  employees: z.number().int().min(1).nullable().describe(`Empleadas por visita`),
  nominal_hour: z.number().min(0).nullable().describe(`Costo de la hora nominal`),
  price_margin: z
    .number()
    .min(0)
    .max(95)
    .nullable()
    .describe(`Margen sobre precio del servicio en % (ganancia ÷ precio sin IVA). "Margen" sin aclarar es este`),
  revenue_percent: z
    .number()
    .min(0)
    .nullable()
    .describe(`Recargo sobre costo del servicio en % (ganancia ÷ costo). Solo si piden recargo, markup o "sobre el costo"`),
  products_price: z.number().min(0).nullable().describe(`Costo mensual de productos en un solo monto, 0 es sin productos`),
  products_revenue_percent: z.number().min(0).nullable().describe(`Recargo sobre productos en %`),
  transportation_cost: z.number().min(0).nullable().describe(`Costo mensual de transporte en un solo monto`),
  ...budgetLineChangesShape,
  extras: z
    .array(z.object({ name: z.string().trim().min(1).max(80), amount: z.number().min(0) }))
    .max(MAX_BUDGET_EXTRAS)
    .nullable()
    .describe(
      `Extras del mes con nombre (un camión, un permiso): suman al costo y llevan la ganancia. Es la lista completa que queda: para sumar uno mandá los que tiene más el nuevo; [] los quita`
    ),
  bse_contribution: z
    .number()
    .min(0)
    .nullable()
    .describe(`BSE (seguro de accidentes) en % del sueldo nominal; los nuevos llevan ${BSE_DEFAULT_PERCENT}`),
  calculateBse: z
    .boolean()
    .nullable()
    .describe(
      `true solo sin BSE (bsePercent null): pone el ${BSE_DEFAULT_PERCENT} % y lo saca de la ganancia; el precio queda igual`
    ),
  calculateIrae: z
    .boolean()
    .nullable()
    .describe(
      `true solo sin IRAE (iraePercent null): pone el ${IRAE_DEFAULT_PERCENT} % de lo facturado sin IVA y lo saca de la ganancia; el precio queda igual`
    ),
  leave_contribution: z
    .number()
    .min(0)
    .max(50)
    .nullable()
    .describe(
      "Licencia en % de la mano de obra (la de Configuración → Presupuestos está en tus instrucciones). Ponerla en uno sin licencia (leavePercent null) sube el precio con la misma ganancia: solo si lo piden"
    ),
  overhead_per_hour: z
    .number()
    .min(0)
    .nullable()
    .describe(
      "Gastos generales en $ por hora del mes (los de Configuración → Presupuestos están en tus instrucciones). Ponerlos en uno sin gastos generales (overheadPerHour null) sube el precio con la misma ganancia: solo si lo piden"
    ),
  // El cálculo toma un IVA 0 como 22 (`|| 22`): aceptarlo mostraría importes
  // con IVA rotulados como sin IVA.
  iva: z
    .number()
    .positive("El IVA tiene que ser mayor que 0: para cotizar sin IVA usá los importes sin IVA del cálculo")
    .nullable()
    .describe(`IVA en %, mayor que 0 (los importes sin IVA ya vienen en el cálculo)`),
  incidence_enabled: z.boolean().nullable().describe(`Solo si piden habilitar o quitar la incidencia`),
  company_enabled: z.boolean().nullable().describe(`Solo si piden habilitar o quitar los aportes patronales`),
  personal_enabled: z.boolean().nullable().describe(`Solo si piden habilitar o quitar los aportes personales`),
  ticket_price: z
    .number()
    .positive()
    .nullable()
    .describe("Precio de un boleto en $: pone la línea Boletos con los viajes del mes de todo el equipo x este precio, sin tocar las otras de transporte"),
  estimateTransport: z.boolean().nullable().describe("true vuelve al transporte estimado en un solo monto, con el boleto a $ 52"),
  estimateProducts: z
    .boolean()
    .nullable()
    .describe("true recalcula los productos: $ 175 cada 4 horas de servicio, al múltiplo de $ 500 más cercano"),
  roundPrice: z
    .boolean()
    .nullable()
    .describe(
      "null sube el precio sin IVA al próximo múltiplo de $ 100, salvo que pidan un porcentaje exacto (margen o recargo); true lo redondea igual; false solo si piden el precio exacto"
    ),
});

export type AgentBudgetChanges = Partial<z.infer<typeof budgetChangesSchema>>;
