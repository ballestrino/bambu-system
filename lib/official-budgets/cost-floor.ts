import { calculateCostFloor, isBelowCostFloor } from "@/lib/budget-cost-floor";
import type { BudgetCostSettingsValues } from "@/schemas/BudgetSchema";

// "Bajo costo" de un oficial: su precio hora del servicio (sin IVA ni
// productos) contra el piso de costo con los valores de hoy, para las mismas
// visitas, horas, personas y transporte. Solo marca: el precio no cambia. Puro.

export type OfficialFloorOption = {
  hasProducts: boolean;
  visits: number;
  visitType: "days" | "week" | "month";
  hoursPerVisit: number;
  employees: number;
  transportationCost: number;
  monthlyWorkload: number;
  netPrice: number;
  hourlyPrice: number;
  calculatedProductsNetPrice: number;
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
      visits: option.visits,
      visit_type: option.visitType,
      hours_per_visit: option.hoursPerVisit,
      employees: option.employees,
      transportation_cost: option.transportationCost,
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
