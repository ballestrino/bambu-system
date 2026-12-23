import { calculateCostFloor, isBelowCostFloor } from "@/lib/budget-cost-floor";
import { officialTeamSource } from "@/lib/official-budgets/lines";
import type { BudgetTeamLine } from "@/schemas/budget-lines";
import type { BudgetCostSettingsValues } from "@/schemas/BudgetSchema";

// "Bajo costo" de un oficial: su precio hora del servicio (sin IVA ni
// productos) contra el piso de costo con los valores de hoy, para las mismas
// visitas, horas, equipo, transporte y extras. Solo marca: el precio no
// cambia. Puro.

export type OfficialFloorOption = {
  hasProducts: boolean;
  visits: number;
  visitType: "days" | "week" | "month";
  hoursPerVisit: number;
  employees: number;
  // Las líneas sumadas al equipo; una versión de antes no las trae.
  team?: BudgetTeamLine[];
  transportationCost: number;
  monthlyWorkload: number;
  netPrice: number;
  hourlyPrice: number;
  calculatedProductsNetPrice: number;
  extrasCost: number;
};

// Los extras no tienen columna: son lo que queda del costo del servicio
// después de mano de obra, cargas, transporte y gastos generales (como en el
// detalle del oficial).
export const officialExtrasCost = (option: {
  calculatedServiceCostBasis: unknown;
  calculatedLaborCost: unknown;
  calculatedContributionsTotal: unknown;
  transportationCost: unknown;
  calculationMetadata: unknown;
}) => {
  const metadata = (option.calculationMetadata ?? {}) as Record<string, unknown>;
  const overhead = typeof metadata.overheadAmount === "number" ? metadata.overheadAmount : 0;
  const extras =
    Number(option.calculatedServiceCostBasis) -
    Number(option.calculatedLaborCost) -
    Number(option.calculatedContributionsTotal) -
    Number(option.transportationCost) -
    overhead;
  // Medio peso de redondeo no es un extra.
  return extras >= 1 ? extras : 0;
};

export type OfficialCostFloor = {
  belowCost: boolean;
  floorHourly: number;
  serviceHourly: number;
};

// La opción sin productos manda; si solo hay con productos, se les saca su precio.
const serviceHourlyOf = (option: OfficialFloorOption) => {
  if (!option.hasProducts) return option.hourlyPrice;
  if (option.monthlyWorkload <= 0) return 0;
  return (option.netPrice - option.calculatedProductsNetPrice) / option.monthlyWorkload;
};

export const officialCostFloor = (
  options: OfficialFloorOption[],
  settings: BudgetCostSettingsValues
): OfficialCostFloor | null => {
  const option = options.find((item) => !item.hasProducts) ?? options[0];
  if (!option) return null;

  const floor = calculateCostFloor(
    {
      ...officialTeamSource(option),
      transportation_cost: option.transportationCost,
      extras: option.extrasCost > 0 ? [{ name: "Extras", amount: option.extrasCost }] : [],
    },
    settings
  );
  if (!floor.canCalculate) return null;

  const serviceHourly = serviceHourlyOf(option);
  return {
    belowCost: isBelowCostFloor(serviceHourly, floor),
    floorHourly: floor.hourly,
    serviceHourly,
  };
};
