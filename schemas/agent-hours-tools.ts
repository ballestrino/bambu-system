import { z } from "zod";

import { AGENT_ATTACHMENT_ID_PATTERN } from "@/lib/agent/attachment-rules";
import { monthKeySchema } from "@/schemas/agent-tools";

// compareHoursSheet (feature 79): plano, sin objetos anidados que puedan ser
// null, para OpenAI y Claude.
const column = (what: string) =>
  z.string().trim().min(1).max(80).nullable().describe(`Encabezado de la columna de ${what}, tal cual; null lo reconoce solo`);

export const compareHoursSheetInputSchema = z.object({
  attachmentId: z
    .string()
    .regex(AGENT_ATTACHMENT_ID_PATTERN)
    .describe("El id de la planilla: sale en su encabezado [Planilla adjunta … · id …]"),
  month: monthKeySchema.describe("Mes de las horas, AAAA-MM; null es el mes actual"),
  sheets: z
    .array(
      z.object({
        sheet: z.string().trim().min(1).max(100).describe("Nombre de la hoja, tal cual"),
        employee: z.string().trim().min(1).max(100).describe("La empleada de esa hoja (nombre o nombre y apellido)"),
      })
    )
    .min(1)
    .max(20)
    .describe("Una por hoja que es de una empleada"),
  dateColumn: column("la fecha"),
  placeColumn: column("el lugar o cliente"),
  startColumn: column("la hora de entrada"),
  endColumn: column("la hora de salida"),
  hoursColumn: column("las horas"),
  extraColumn: column("las horas extra, que valen si la de horas está vacía"),
});

export type CompareHoursSheetInput = z.infer<typeof compareHoursSheetInputSchema>;
