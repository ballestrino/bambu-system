import { defaultBudgetValues } from "@/schemas/BudgetSchema";

// De la hora en mano a la nominal y al revés: la nominal menos los aportes
// personales es lo que se cobra en mano. Puro: lo usan el conversor de
// Herramientas, el del Generador y Panda.
export const DEFAULT_PERSONAL_PERCENT = defaultBudgetValues.personal_contribution;

const round = (value: number) => Math.round(Number((value * 100).toPrecision(12))) / 100;

const isPercent = (value: number) => value >= 0 && value < 100;

// null: falta un dato o el porcentaje no sirve.
export const nominalFromTakeHome = (takeHome: number, percent: number = DEFAULT_PERSONAL_PERCENT) =>
  takeHome > 0 && isPercent(percent) ? round(takeHome / (1 - percent / 100)) : null;

export const takeHomeFromNominal = (nominal: number, percent: number = DEFAULT_PERSONAL_PERCENT) =>
  nominal > 0 && isPercent(percent) ? round(nominal * (1 - percent / 100)) : null;
