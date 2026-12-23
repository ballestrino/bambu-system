import { calculateBudgetTotals, type BudgetCalculationValues } from "@/lib/budget-calculations";
import {
  BSE_DEFAULT_PERCENT,
  defaultBudgetValues,
  IRAE_DEFAULT_PERCENT,
  type BudgetCostSettingsValues,
} from "@/schemas/BudgetSchema";

// El piso de costo: lo mínimo que hay que cobrar por hora (sin IVA) para no
// perder plata con los valores de hoy (Configuración → Presupuestos): hora
// nominal, aportes y cargas de siempre, licencia, BSE, gastos generales e
// IRAE, sin ganancia. Las horas, el transporte y los extras son los del
// presupuesto. Los productos no cuentan: se cobran aparte. Una línea sumada al
// equipo vale su propia hora si es más alta que la de hoy (un vidriero). Puro.

export type CostFloor = {
  canCalculate: boolean;
  hourly: number;
  service: number;
  totalHours: number;
};

// Medio centavo de tolerancia: un precio igual al piso no es "bajo costo".
const TOLERANCE = 0.005;

export const costFloorValues = (
  values: BudgetCalculationValues,
  settings: BudgetCostSettingsValues
): BudgetCalculationValues => ({
  ...values,
  nominal_hour: settings.nominalHour,
  team: (Array.isArray(values.team) ? values.team : []).map((line) => ({
    ...line,
    nominal_hour: Math.max(Number(line?.nominal_hour) || 0, settings.nominalHour),
  })),
  personal_enabled: true,
  personal_contribution: defaultBudgetValues.personal_contribution,
  company_enabled: true,
  company_contribution: defaultBudgetValues.company_contribution,
  incidence_enabled: true,
  incidence_contribution: defaultBudgetValues.incidence_contribution,
  bse_contribution: BSE_DEFAULT_PERCENT,
  leave_contribution: settings.leavePercent,
  overhead_per_hour: settings.overheadPerHour,
  irae_percent: IRAE_DEFAULT_PERCENT,
  revenue_percent: 0,
  products_price: 0,
  product_items: null,
  products_revenue_percent: 0,
});

export const calculateCostFloor = (
  values: BudgetCalculationValues,
  settings: BudgetCostSettingsValues
): CostFloor => {
  const totals = calculateBudgetTotals(costFloorValues(values, settings));
  const canCalculate = totals.totalHours > 0;
  return {
    canCalculate,
    hourly: canCalculate ? totals.priceNoTaxService / totals.totalHours : 0,
    service: totals.priceNoTaxService,
    totalHours: totals.totalHours,
  };
};

export const isBelowCostFloor = (hourlyPrice: number, floor: CostFloor) =>
  floor.canCalculate && hourlyPrice < floor.hourly - TOLERANCE;
