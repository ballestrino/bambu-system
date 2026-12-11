// Licencia y gastos generales de un presupuesto: null (o vacío) es un
// presupuesto guardado antes de que existieran, cuyo precio no los incluye.
export const hasBudgetValue = (value: unknown) => value !== null && value !== undefined && value !== "";
