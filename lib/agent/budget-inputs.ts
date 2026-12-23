import { productsCostOf, transportCostOf } from "@/lib/budget-lines";
import { priceMarginForMarkup, readMarginMode } from "@/lib/budget-margin";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Los insumos que ven el modelo y la UI, aportes incluidos: un campo que no se
// muestra es un campo que el modelo termina adivinando.
export const describeBudgetInputs = (values: BudgetFormValues) => ({
  visits: values.visits,
  visitType: values.visit_type,
  hoursPerVisit: values.hours_per_visit,
  employees: values.employees,
  nominalHour: values.nominal_hour,
  // revenuePercent es el recargo sobre costo; priceMarginPercent, el margen
  // sobre precio del servicio; marginMode, con cuál se pidió.
  revenuePercent: values.revenue_percent,
  priceMarginPercent: Math.round(priceMarginForMarkup(Number(values.revenue_percent) || 0, values.irae_percent) * 100) / 100,
  marginMode: readMarginMode(values.margin_mode),
  productsPrice: productsCostOf(values),
  productsRevenuePercent: values.products_revenue_percent,
  transportationCost: transportCostOf(values),
  // Las líneas, con los nombres de los changes: el modelo devuelve la lista
  // entera. null: el costo es un monto suelto. team no incluye al equipo principal.
  team: values.team ?? [],
  transportItems: values.transport_items ?? null,
  productItems: values.product_items ?? null,
  extras: values.extras,
  // null: presupuesto anterior al BSE, sin calcular (se calcula con calculateBse).
  bsePercent: values.bse_contribution ?? null,
  // null: anterior al IRAE, su precio no lo incluye (se calcula con calculateIrae).
  iraePercent: values.irae_percent ?? null,
  leavePercent: values.leave_contribution ?? null, // null: anterior, su precio no los incluye
  overheadPerHour: values.overhead_per_hour ?? null,
  ivaPercent: values.iva,
  contributions: {
    incidence: values.incidence_enabled ? values.incidence_contribution : 0,
    company: values.company_enabled ? values.company_contribution : 0,
    personal: values.personal_enabled ? values.personal_contribution : 0,
  },
});
