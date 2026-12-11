"use client";

import { createContext, useContext } from "react";

import { DEFAULT_BUDGET_COST_SETTINGS, type BudgetCostSettingsValues } from "@/schemas/BudgetSchema";

// Configuración → Presupuestos para los campos del Generador y del editor:
// la página la lee en el servidor. Sin proveedor (el editor del agente), los
// valores de BudgetSchema.
const BudgetCostSettingsContext = createContext<BudgetCostSettingsValues>(DEFAULT_BUDGET_COST_SETTINGS);

export const BudgetCostSettingsProvider = ({
  children,
  settings,
}: {
  children: React.ReactNode;
  settings: BudgetCostSettingsValues;
}) => <BudgetCostSettingsContext.Provider value={settings}>{children}</BudgetCostSettingsContext.Provider>;

export const useBudgetCostSettings = () => useContext(BudgetCostSettingsContext);
