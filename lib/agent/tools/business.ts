import "server-only";

import { tool } from "ai";

import { getBudgetCostSettings } from "@/data/budget-cost-settings";
import { businessProfileWith } from "@/lib/agent/business-profile";
import { DEFAULT_PERSONAL_PERCENT, nominalFromTakeHome, takeHomeFromNominal } from "@/lib/nominal-rate";
import { formatMonthLabel, formatToday, getCurrentMonthKey } from "@/lib/agent/month";
import { runTool, toolError, toolOk } from "@/lib/agent/tool-result";
import { convertNominalHourInputSchema } from "@/schemas/agent-products";
import { emptyInputSchema } from "@/schemas/agent-tools";

export const createBusinessTools = () => ({
  getBusinessProfile: tool({
    description:
      "Datos fijos del negocio (contacto, IVA, aportes BPS, transporte, multiplicador semanal, valores por defecto) y la fecha y el mes actuales en Montevideo. Ya están en tus instrucciones: usala si necesitás la fecha o el detalle completo.",
    inputSchema: emptyInputSchema,
    execute: async () => {
      const month = getCurrentMonthKey();
      return toolOk({
        card: "business" as const,
        profile: businessProfileWith(await getBudgetCostSettings()),
        today: formatToday(),
        month,
        monthLabel: formatMonthLabel(month),
      });
    },
  }),

  convertNominalHour: tool({
    description:
      "Pasa una hora de lo que se cobra en mano a nominal, o al revés, descontando los aportes personales. Usala cuando dan la tarifa de una persona en mano: nominal_hour siempre va en nominal.",
    inputSchema: convertNominalHourInputSchema,
    execute: ({ amount, from, personalPercent }) =>
      runTool("convertNominalHour", async () => {
        const percent = personalPercent ?? DEFAULT_PERSONAL_PERCENT;
        const converted = from === "take_home" ? nominalFromTakeHome(amount, percent) : takeHomeFromNominal(amount, percent);
        if (converted === null) return toolError("cannot_convert", "Con esos datos no se puede calcular la hora.");
        return toolOk({
          card: "nominal-hour" as const,
          takeHome: from === "take_home" ? amount : converted,
          nominal: from === "take_home" ? converted : amount,
          personalPercent: percent,
        });
      }),
  }),
});
