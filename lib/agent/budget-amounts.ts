import type { BudgetCalculation } from "@/lib/agent/budget-calculation";

// Los importes que el agente puede citar: los de un cálculo y los de una
// opción guardada. Puro.

// Los importes que un cálculo permite citar.
export const getCalculationAmounts = (calculation: BudgetCalculation) =>
  [calculation.withoutProducts, calculation.withProducts].flatMap((option) =>
    option ? [option.net, option.iva, option.final, option.hourlyNet] : []
  );

// Los importes de una opción guardada con la misma aritmética que
// formatBudgetForAI: el precio guardado es el final, con IVA.
export const getStoredOptionAmounts = (options: { price: number; iva: number }[]) =>
  options.flatMap(({ price, iva }) => {
    const final = Number(price) || 0;
    const net = final / (1 + (Number(iva) || 0) / 100);
    return [net, final - net, final].map((amount) => Number(amount.toFixed(2)));
  });
