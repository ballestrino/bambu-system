// Catálogo de tools del agente: nombre, etiqueta en español y tipo. Módulo
// puro: lo usan las habilidades (allowlist), el check y la UI (chips).
export const AGENT_TOOL_KINDS = {
  read: "Lectura",
  calc: "Cálculo",
  proposal: "Propuesta",
  draft: "Borrador",
} as const;

export type AgentToolKind = keyof typeof AGENT_TOOL_KINDS;

export const AGENT_TOOL_CATALOG = {
  getBusinessProfile: { label: "Datos del negocio", kind: "read" },
  searchOfficialBudgets: { label: "Busca precios oficiales", kind: "read" },
  listOfficialBudgets: { label: "Lista presupuestos oficiales", kind: "read" },
  getOfficialBudget: { label: "Abre un presupuesto oficial", kind: "read" },
  searchBudgets: { label: "Busca presupuestos", kind: "read" },
  findMatchingBudgets: { label: "Busca presupuestos iguales", kind: "read" },
  getBudget: { label: "Abre un presupuesto", kind: "read" },
  calculateBudget: { label: "Calcula un presupuesto", kind: "calc" },
  solveForTargetPrice: { label: "Calcula el margen para un precio", kind: "calc" },
  compareBudgets: { label: "Compara precios en una tabla", kind: "calc" },
  convertNominalHour: { label: "Convierte en mano a nominal", kind: "calc" },
  searchProducts: { label: "Busca productos y paquetes", kind: "read" },
  proposeSaveProduct: { label: "Propone guardar un producto", kind: "proposal" },
  proposeSavePackage: { label: "Propone guardar un paquete", kind: "proposal" },
  getFinancialSnapshot: { label: "Resumen financiero del mes", kind: "read" },
  getFinancialTrend: { label: "Tendencia financiera", kind: "read" },
  getJobProfitability: { label: "Rentabilidad de trabajos", kind: "read" },
  getPayrollSummary: { label: "Sueldos del mes", kind: "read" },
  compareHoursSheet: { label: "Compara una planilla de horas", kind: "read" },
  queryOperations: { label: "Consulta operaciones", kind: "read" },
  listEmails: { label: "Lee la casilla de correo", kind: "read" },
  readEmail: { label: "Abre un correo", kind: "read" },
  groupBudgetRequests: { label: "Agrupa pedidos de presupuesto", kind: "read" },
  draftEmail: { label: "Redacta un mensaje", kind: "draft" },
  proposeCreateBudget: { label: "Propone crear un presupuesto", kind: "proposal" },
  proposeUpdateBudget: { label: "Propone guardar cambios", kind: "proposal" },
  proposeDuplicateBudget: { label: "Propone duplicar un presupuesto", kind: "proposal" },
  proposePublishOfficialBudget: { label: "Propone publicar como oficial", kind: "proposal" },
  proposeCreateVisits: { label: "Propone crear visitas", kind: "proposal" },
  proposeUpdateVisit: { label: "Propone cambiar una visita", kind: "proposal" },
  proposeUpdateVisits: { label: "Propone cambiar varias visitas", kind: "proposal" },
  proposeArchiveVisit: { label: "Propone eliminar una visita", kind: "proposal" },
  searchMemory: { label: "Busca en la memoria", kind: "read" },
  proposeMemory: { label: "Propone recordar", kind: "proposal" },
  proposeInstructionChange: { label: "Propone cambiar una regla", kind: "proposal" },
  getBillingSummary: { label: "Resumen de facturación", kind: "read" },
  listInvoices: { label: "Lista facturas", kind: "read" },
  getInvoice: { label: "Abre una factura", kind: "read" },
  lookupRut: { label: "Consulta un RUT en DGI", kind: "read" },
  draftInvoices: { label: "Arma el borrador de facturas", kind: "draft" },
  prepareCreditNote: { label: "Prepara una nota de crédito", kind: "draft" },
  suggestReceiverJobs: { label: "Sugiere el trabajo de cada cliente", kind: "read" },
  findBillingClient: { label: "Busca un cliente en las facturas", kind: "read" },
  fillInvoiceForm: { label: "Completa la factura", kind: "draft" },
  fillWebFormReply: { label: "Escribe la respuesta del formulario", kind: "draft" },
} as const satisfies Record<string, { label: string; kind: AgentToolKind }>;

export type AgentToolName = keyof typeof AGENT_TOOL_CATALOG;

export const AGENT_TOOL_NAMES = Object.keys(AGENT_TOOL_CATALOG) as AgentToolName[];

export const isAgentToolName = (value: string): value is AgentToolName =>
  Object.hasOwn(AGENT_TOOL_CATALOG, value);
