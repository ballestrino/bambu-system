"use server";

import { revalidatePath } from "next/cache";

import { getBudgetCostSettings } from "@/data/budget-cost-settings";
import { db } from "@/lib/db";
import { getActionErrorMessage } from "@/lib/ops/action-error";
import { requireAdminSession } from "@/lib/require-admin-session";
import { BudgetCostSettingsSchema } from "@/schemas/BudgetSchema";

export const readBudgetCostSettings = async () => {
  try {
    await requireAdminSession();
    return { settings: await getBudgetCostSettings() };
  } catch (error) {
    console.error("Error reading budget cost settings:", error);
    return { error: getActionErrorMessage(error, "No se pudo leer la configuración de presupuestos") };
  }
};

// Cambia los valores con que arrancan los presupuestos nuevos y el piso de
// costo. Los presupuestos guardados no se tocan.
export const updateBudgetCostSettings = async (values: unknown) => {
  try {
    const session = await requireAdminSession();
    const parsed = BudgetCostSettingsSchema.safeParse(values);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
    }

    await db.budgetCostSettings.upsert({
      where: { id: "default" },
      create: { id: "default", ...parsed.data, updatedById: session.user.id },
      update: { ...parsed.data, updatedById: session.user.id },
    });
    revalidatePath("/dashboard/budgets", "layout");
    revalidatePath("/dashboard/official-budgets", "layout");

    return { success: "Configuración guardada", settings: await getBudgetCostSettings() };
  } catch (error) {
    console.error("Error updating budget cost settings:", error);
    return { error: getActionErrorMessage(error, "No se pudo guardar la configuración de presupuestos") };
  }
};
