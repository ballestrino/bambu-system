import { z } from "zod";

import { MAX_PRODUCT_LINES, MAX_TEAM_LINES, MAX_TRANSPORT_LINES, VisitTypeEnum } from "@/schemas/budget-lines";

// Las líneas de equipo, transporte y productos como las pide una tool: las
// formas de budget-lines.ts sin conversiones, valores por defecto ni refine,
// que no pasan a un JSON Schema. visits y visit_type en pareja los valida
// teamFrequencyError (lib/agent/budget-line-changes.ts).
const teamLineSchema = z.object({
  role: z.string().trim().min(1).max(60),
  employees: z.number().int().min(1),
  hours_per_visit: z.number().min(0),
  nominal_hour: z.number().min(0),
  visits: z.number().min(0).nullable(),
  visit_type: VisitTypeEnum.nullable(),
});

const transportItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  amount: z.number().min(0),
});

const productItemSchema = z.object({
  product_id: z.string().max(40).nullable(),
  package_name: z.string().trim().max(80).nullable(),
  name: z.string().trim().min(1).max(120),
  presentation: z.string().trim().max(80).nullable(),
  quantity: z.number().min(0),
  unit_price: z.number().min(0),
});

// Cada descripción se repite en las cinco tools que llevan changes: cortas.
export const budgetLineChangesShape = {
  team: z
    .array(teamLineSchema)
    .max(MAX_TEAM_LINES)
    .nullable()
    .describe(
      `Personas además del equipo principal, con otro rol o tarifa (vidriero, supervisora). visits y visit_type: los dos o ninguno; null es la frecuencia del servicio. Lista completa que queda; [] las quita`
    ),
  transport_items: z
    .array(transportItemSchema)
    .max(MAX_TRANSPORT_LINES)
    .nullable()
    .describe(`Transporte en líneas con nombre, en vez de transportation_cost. Lista completa que queda`),
  product_items: z
    .array(productItemSchema)
    .max(MAX_PRODUCT_LINES)
    .nullable()
    .describe(
      `Productos en líneas, en vez de products_price: unit_price sin IVA, de searchProducts o dicho por el usuario. Lista completa que queda`
    ),
};
