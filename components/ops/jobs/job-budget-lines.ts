import { productLinesText, teamLineText, transportLinesText } from "@/components/budgets/common/budget-lines-text";
import { formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { readBudgetExtras } from "@/lib/budget-extras";
import { readProductItems, readTransportItems } from "@/lib/budget-lines";
import { hasExtraTeam, listTeamLines, readBudgetTeam, teamMonthlyHours, teamPeople } from "@/lib/budget-team";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// La opción del presupuesto como la guardó la foto del trabajo. Puro.

export const mapSnapshotOptionToBudgetValues = (option: Record<string, unknown>) => ({
  company_contribution: Number(option.companyContribution ?? 0),
  company_enabled: Number(option.companyContribution ?? 0) > 0,
  employees: Number(option.employees ?? 1),
  extras: readBudgetExtras(option.extras),
  // Una foto de antes de las líneas: equipo principal solo y montos sueltos.
  team: readBudgetTeam(option.team),
  transport_items: readTransportItems(option.transportItems),
  product_items: readProductItems(option.productItems),
  has_products: Boolean(option.hasProducts),
  hours_per_visit: Number(option.hoursPerVisit ?? 0),
  incidence_contribution: Number(option.incidenceContribution ?? 0),
  incidence_enabled: Number(option.incidenceContribution ?? 0) > 0,
  iva: Number(option.iva ?? 0),
  // Una foto de antes del IRAE no lo trae: su precio no lo incluye.
  irae_percent: option.iraePercent == null ? null : Number(option.iraePercent),
  // Ni el BSE, la licencia ni los gastos generales.
  bse_contribution: option.bseContribution == null ? null : Number(option.bseContribution),
  leave_contribution: option.leavePercent == null ? null : Number(option.leavePercent),
  overhead_per_hour: option.overheadPerHour == null ? null : Number(option.overheadPerHour),
  nominal_hour: Number(option.nominalHour ?? 0),
  nominal_salary: Number(option.nominalSalary ?? 0),
  personal_contribution: Number(option.personalContribution ?? 0),
  personal_enabled: Number(option.personalContribution ?? 0) > 0,
  price: Number(option.price ?? 0),
  products_iva: Number(option.productsIva ?? 0),
  products_price: Number(option.productsPrice ?? 0),
  products_revenue_percent: Number(option.productsRevenuePercent ?? 0),
  revenue_percent: Number(option.revenuePercent ?? 0),
  transportation_cost: Number(option.transportationCost ?? 0),
  visit_type:
    option.visitType === "month" || option.visitType === "days" ? option.visitType : "week",
  visits: Number(option.visits ?? 0),
}) satisfies Partial<BudgetFormValues> & { has_products?: boolean };

// "Horas y equipo" de todo el equipo. Con líneas sumadas, las horas por visita
// de cada una van aparte, en jobBudgetLines.
export const jobTeamAndHours = (option: Record<string, unknown>) => {
  const values = mapSnapshotOptionToBudgetValues(option);
  const people = teamPeople(values);
  return [
    `${formatBudgetNumber(teamMonthlyHours(values))} hs al mes`,
    `${people} ${people === 1 ? "persona" : "personas"}`,
    ...(hasExtraTeam(values.team) ? [] : [`${formatBudgetNumber(values.hours_per_visit)} hs por visita`]),
  ].join(" · ");
};

// Solo lo que se cargó por líneas; una foto de antes no agrega nada.
export const jobBudgetLines = (option: Record<string, unknown>) => {
  const values = mapSnapshotOptionToBudgetValues(option);
  return [
    { label: "Equipo", value: hasExtraTeam(values.team) ? listTeamLines(values).map(teamLineText).join("\n") : "" },
    { label: "Transporte", value: transportLinesText(values.transport_items) },
    { label: "Productos", value: productLinesText(values.product_items) },
  ].filter((item) => item.value);
};
