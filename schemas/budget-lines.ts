import * as z from "zod";

// Las líneas de un presupuesto (features 83, 84 y 86). Se guardan como JSON en
// BudgetOption y se leen con lib/budget-team.ts y lib/budget-lines.ts.

export const VisitTypeEnum = z.enum(["days", "week", "month"]);

export const MAX_TEAM_LINES = 20;
export const MAX_TRANSPORT_LINES = 20;
export const MAX_PRODUCT_LINES = 100;

// Una línea más del equipo, con su rol y su tarifa (un vidriero, una
// supervisora, otra empleada con otra hora). La primera línea, el equipo
// principal, son los campos de siempre: employees, hours_per_visit y
// nominal_hour. Sin frecuencia propia (null) va las mismas veces que el servicio.
export const BudgetTeamLineSchema = z
  .object({
    role: z.string().trim().min(1, "Poné el rol").max(60),
    employees: z.coerce.number().int("Personas enteras").min(1, "Al menos 1 persona"),
    hours_per_visit: z.coerce.number().min(0, "No puede ser negativo"),
    nominal_hour: z.coerce.number().min(0, "No puede ser negativo"),
    visits: z.coerce.number().min(0, "No puede ser negativo").nullable().default(null),
    visit_type: VisitTypeEnum.nullable().default(null),
  })
  .refine((line) => (line.visits === null) === (line.visit_type === null), {
    message: "Completá cada cuánto va",
    path: ["visits"],
  });

export type BudgetTeamLine = z.infer<typeof BudgetTeamLineSchema>;

// Un costo de transporte del mes con nombre (boletos, traslado de productos,
// viáticos).
export const BudgetTransportItemSchema = z.object({
  name: z.string().trim().min(1, "Poné un nombre al transporte").max(80),
  amount: z.coerce.number().min(0, "El monto no puede ser negativo"),
});

export type BudgetTransportItem = z.infer<typeof BudgetTransportItemSchema>;

// Un producto del mes, con el precio del catálogo al agregarlo: si después
// cambia en el catálogo, el presupuesto no se mueve. unit_price va sin IVA.
// Un producto escrito a mano no tiene product_id; package_name agrupa los que
// entraron con un paquete.
export const BudgetProductItemSchema = z.object({
  product_id: z.string().max(40).nullable().default(null),
  package_name: z.string().trim().max(80).nullable().default(null),
  name: z.string().trim().min(1, "Poné un nombre al producto").max(120),
  presentation: z.string().trim().max(80).nullable().default(null),
  quantity: z.coerce.number().min(0, "La cantidad no puede ser negativa"),
  unit_price: z.coerce.number().min(0, "El precio no puede ser negativo"),
});

export type BudgetProductItem = z.infer<typeof BudgetProductItemSchema>;
