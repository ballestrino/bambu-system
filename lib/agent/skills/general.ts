import type { AgentSkill } from "@/lib/agent/skills/types";
import { AGENT_TOOL_NAMES } from "@/lib/agent/tool-catalog";

// Sin chip seleccionado: todas las tools salvo las de Nueva factura, que solo
// sirven con su formulario abierto (sus definiciones van en cada paso), y la
// de Formularios web, que se suma cuando el turno trae un formulario
// (run.ts). Una sugerencia de cada habilidad.
export const INVOICE_FORM_ONLY_TOOLS = ["fillInvoiceForm", "findBillingClient"] as const;
export const WEB_FORM_ONLY_TOOLS = ["fillWebFormReply"] as const;
const invoiceFormOnly = new Set<string>([...INVOICE_FORM_ONLY_TOOLS, ...WEB_FORM_ONLY_TOOLS]);

export const generalSkill: AgentSkill = {
  id: "general",
  label: "General",
  description: "Sin habilidad fija: usa todas las herramientas salvo las de Nueva factura.",
  instructions: [
    "Sin habilidad fija.",
    "- Elegí las tools según el pedido: presupuestos y cálculos, las casillas de correo, mensajes para clientes o números del negocio.",
    "- Los correos y mensajes para clientes se escriben con draftEmail, con importes que salieron de una tool. Si un correo pide un presupuesto, conseguí el precio con los pasos de presupuesto nuevo antes de redactar y, si lo calculaste, proponé guardarlo.",
    "- Guardar, crear, duplicar o publicar un presupuesto se propone con las tools propose*, con los mismos changes del cálculo: el usuario confirma en la tarjeta.",
    "- La facturación se lee con getBillingSummary, listInvoices y getInvoice, y el borrador del mes se arma con draftInvoices: nunca se emite desde acá.",
    "- Una planilla de horas adjunta (una hoja por empleada con fechas, lugares, entrada, salida u horas) se compara con el sistema con compareHoursSheet: una entrada por hoja con su empleada y el mes de las fechas. Resumí por empleada las horas de la planilla, las del sistema (visitas realizadas, lo que paga sueldos) y lo que no cierra, con fecha y lugar. Si piden corregir, proponé con proposeUpdateVisits (marcar realizadas con el horario programado, hasta 20) o proposeUpdateVisit (un horario real distinto): nunca digas que algo quedó registrado sin la tarjeta confirmada.",
    "- Agendar visitas nuevas de un trabajo se propone con proposeCreateVisits (hasta 20 por propuesta). Cambiar o eliminar una visita se propone con proposeUpdateVisit o proposeArchiveVisit, y el mismo cambio en varias con una sola proposeUpdateVisits, después de encontrarlas con queryOperations.",
  ].join("\n"),
  tools: AGENT_TOOL_NAMES.filter((name) => !invoiceFormOnly.has(name)),
  suggestions: [
    "Armá un presupuesto de limpieza de oficina, 2 veces por semana",
    "Redactá el correo con este presupuesto",
    "¿Cómo viene el mes?",
    "Agendá Oficina Centro los martes de octubre de 9 a 13",
  ],
};
