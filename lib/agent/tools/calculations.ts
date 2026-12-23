import "server-only";

import { tool } from "ai";
import { getBudgetCostSettings } from "@/data/budget-cost-settings";

import { applyAgentChanges } from "@/lib/agent/agent-pricing";
import {
  describeBudgetInputs,
  getCalculationAmounts,
  runBudgetCalculation,
  solveTargetPrice,
} from "@/lib/agent/budget-calculation";
import { describeLineChanges } from "@/lib/agent/budget-line-diff";
import { addToolGrounding } from "@/lib/agent/grounding";
import {
  resolveBudgetBase,
  type AgentToolContext,
  type BudgetBase,
} from "@/lib/agent/tools/context";
import { hideFromModel, runTool, toolError, toolOk } from "@/lib/agent/tool-result";
import {
  calculateBudgetInputSchema,
  solveForTargetPriceInputSchema,
} from "@/schemas/agent-tools";

const describeBase = (base: BudgetBase) => ({
  source: base.source,
  name: base.name,
  slug: base.slug,
});

// Las líneas que cambian respecto de la base, para la tarjeta: el modelo ya
// tiene las listas en inputs. Un presupuesto nuevo no tiene con qué comparar.
const lineChangesFrom = (base: BudgetBase, values: BudgetBase["values"]) =>
  base.source === "defaults" ? [] : describeLineChanges(base.values, values);

// Cálculos puros sobre las fórmulas del formulario. Nunca guardan nada.
// values (el formulario completo) es para editar y guardar desde la tarjeta:
// el modelo no lo ve, ni lineChanges. Las reglas de precio (precio lindo, productos en
// múltiplos de $ 500, estimados de un presupuesto nuevo) son las de
// agent-pricing.ts, las mismas que usan las propuestas.
export const createCalculationTools = (ctx: AgentToolContext) => ({
  calculateBudget: tool({
    description:
      "Calcula un presupuesto con las fórmulas del formulario: parte del presupuesto en contexto (u otro por slug, o de los valores por defecto) y aplica cambios de margen sobre precio (price_margin), recargo sobre costo (revenue_percent), horas, visitas, empleadas, otras líneas de equipo, productos, transporte, extras, BSE o IRAE (calculateBse y calculateIrae los agregan a un presupuesto que no los tiene sacándolos de la ganancia, con el mismo precio). En changes, null en todo salvo lo que el usuario pidió cambiar: el resto sale de la base, no copies valores. changedFields dice qué cambió de verdad. Un presupuesto nuevo estima transporte y productos. Si el precio cambia, sube el total sin IVA al próximo múltiplo de $ 100 ajustando el recargo, y rounding dice de cuánto a cuánto. Devuelve totales sin y con productos, IVA, precio por hora y margins: por opción, ganancia, margen sobre precio, recargo sobre costo y el aviso de margen bajo. No guarda nada.",
    inputSchema: calculateBudgetInputSchema,
    execute: (input) =>
      runTool("calculateBudget", async () => {
        const base = await resolveBudgetBase(ctx, input);
        if ("error" in base) return toolError("not_found", base.error);

        const { values, changedFields, rounding, keepPriceError } = applyAgentChanges(base, input.changes ?? {});
        if (keepPriceError) return toolError(keepPriceError.code, keepPriceError.message);
        const calculation = runBudgetCalculation(values, await getBudgetCostSettings());
        const grounding = { amounts: getCalculationAmounts(calculation) };
        addToolGrounding(ctx.grounding, grounding);

        return toolOk({
          card: "budget-totals" as const,
          base: describeBase(base),
          changedFields,
          rounding,
          lineChanges: lineChangesFrom(base, values),
          inputs: describeBudgetInputs(values),
          calculation,
          grounding,
          values,
        });
      }),
    toModelOutput: hideFromModel("values", "lineChanges"),
  }),

  solveForTargetPrice: tool({
    description:
      "Calcula la ganancia necesaria para llegar a un precio objetivo sin IVA: por hora (hourly) o total mensual del servicio sin productos (service). Devuelve los dos porcentajes: margen sobre precio y recargo sobre costo (revenuePercent), y el aviso de margen bajo en margins. El precio objetivo no se redondea. Si el objetivo no cubre el costo, la ganancia queda en 0 y wasClamped es true. No guarda nada.",
    inputSchema: solveForTargetPriceInputSchema,
    execute: (input) =>
      runTool("solveForTargetPrice", async () => {
        const base = await resolveBudgetBase(ctx, input);
        if ("error" in base) return toolError("not_found", base.error);

        // El objetivo es el precio pedido: se estima un presupuesto nuevo,
        // pero no se redondea.
        const { values, changedFields, keepPriceError } = applyAgentChanges(base, { ...input.changes, roundPrice: false });
        if (keepPriceError) return toolError(keepPriceError.code, keepPriceError.message);
        const solved = solveTargetPrice(values, { kind: input.target, amount: input.amount });
        if (!solved) {
          return toolError(
            "cannot_solve",
            "No hay horas ni costo de servicio para calcular la ganancia. Revisá visitas, horas y empleadas."
          );
        }
        const calculation = runBudgetCalculation(solved.values, await getBudgetCostSettings());
        const grounding = { amounts: getCalculationAmounts(calculation) };
        addToolGrounding(ctx.grounding, grounding);

        return toolOk({
          card: "budget-totals" as const,
          base: describeBase(base),
          changedFields: [...new Set([...changedFields, "revenue_percent" as const])],
          lineChanges: lineChangesFrom(base, solved.values),
          target: { kind: input.target, amount: input.amount },
          revenuePercent: solved.revenuePercent,
          wasClamped: solved.wasClamped,
          minimumHourlyPrice: solved.minimumHourlyPrice,
          minimumServicePrice: solved.minimumServicePrice,
          inputs: describeBudgetInputs(solved.values),
          calculation,
          grounding,
          values: solved.values,
        });
      }),
    toModelOutput: hideFromModel("values", "lineChanges"),
  }),
});
