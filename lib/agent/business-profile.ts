import { PRODUCT_MARGIN_PCT } from "@/lib/budget-calculations";
import {
  URUGUAY_EMPLOYER_BPS_PERCENT,
  URUGUAY_PERSONAL_BPS_BASE_PERCENT,
} from "@/lib/ops/finance/payroll-accruals";
import { DEFAULT_OPS_TIMEZONE } from "@/lib/ops/timezone";
import { priceMarginForMarkup } from "@/lib/budget-margin";
import {
  DEFAULT_BUDGET_COST_SETTINGS,
  defaultBudgetValues,
  type BudgetCostSettingsValues,
} from "@/schemas/BudgetSchema";

// Única fuente de los datos del negocio que usa el agente. Lo que ya existe
// en el código se importa; check:agent-tools asserta el resto contra sus
// originales (transporte por visita, multiplicador semanal, productos).
export const BUSINESS_PROFILE = {
  name: "Bambú Servicios Integrales",
  phone: "096 800 006",
  website: "www.bambu-servicios.com",
  signature: "Equipo de Bambú Servicios Integrales",
  currency: "UYU",
  timeZone: DEFAULT_OPS_TIMEZONE,
  ivaPercent: defaultBudgetValues.iva,
  weeklyMultiplier: 4.32,
  transportPerVisit: 52,
  productsPricePerFourHours: 175,
  productMarginPercent: PRODUCT_MARGIN_PCT,
  // Reglas de precio del agente: el total mensual del servicio
  // sin IVA sube al próximo múltiplo de priceStep y los productos van al
  // múltiplo de productsStep más cercano.
  priceStep: 100,
  productsStep: 500,
  employerBpsPercent: URUGUAY_EMPLOYER_BPS_PERCENT,
  personalBpsPercent: URUGUAY_PERSONAL_BPS_BASE_PERCENT,
  budgetDefaults: {
    employees: defaultBudgetValues.employees,
    nominalHour: defaultBudgetValues.nominal_hour,
    // Recargo sobre costo de un presupuesto nuevo y su margen sobre precio.
    revenuePercent: defaultBudgetValues.revenue_percent,
    priceMarginPercent: Math.round(priceMarginForMarkup(defaultBudgetValues.revenue_percent, defaultBudgetValues.irae_percent) * 10) / 10,
    incidencePercent: defaultBudgetValues.incidence_contribution,
    companyPercent: defaultBudgetValues.company_contribution,
    personalPercent: defaultBudgetValues.personal_contribution,
    leavePercent: defaultBudgetValues.leave_contribution ?? 0,
    overheadPerHour: defaultBudgetValues.overhead_per_hour ?? 0,
  },
  payrollInArrears:
    "Los sueldos se pagan a mes vencido: lo que se paga en un mes liquida las horas trabajadas el mes anterior.",
} as const;

const percent = (value: number) =>
  `${value.toLocaleString("es-UY", { maximumFractionDigits: 3 })} %`;

// La hora nominal, la licencia y los gastos generales salen de Configuración →
// Presupuestos (getBudgetCostSettings): sin ellos, los de BudgetSchema.
export const businessProfileWith = (settings: BudgetCostSettingsValues = DEFAULT_BUDGET_COST_SETTINGS) => ({
  ...BUSINESS_PROFILE,
  budgetDefaults: {
    ...BUSINESS_PROFILE.budgetDefaults,
    nominalHour: settings.nominalHour,
    leavePercent: settings.leavePercent,
    overheadPerHour: settings.overheadPerHour,
  },
  marginThresholds: {
    low: settings.marginLowPercent,
    veryLow: settings.marginVeryLowPercent,
    critical: settings.marginCriticalPercent,
  },
});

// Bloque del prompt. Cada línea es un dato que el agente puede citar sin
// llamar a una tool.
export const formatBusinessProfile = (settings?: BudgetCostSettingsValues) => {
  const profile = businessProfileWith(settings);
  const defaults = profile.budgetDefaults;
  return [
    `- Empresa: ${profile.name}. Teléfono ${profile.phone}, web ${profile.website}.`,
    `- Moneda: pesos uruguayos (${profile.currency}). IVA ${percent(profile.ivaPercent)}.`,
    "- Régimen general de IVA desde el 16/11/2026: el IVA se suma al precio, por eso los precios para clientes van \"+ IVA\". La nota de Literal E ya no se usa: no la escribas, aunque aparezca en mensajes anteriores.",
    `- Visitas semanales: por mes se multiplican por ${profile.weeklyMultiplier.toLocaleString("es-UY")}.`,
    `- Transporte: $ ${profile.transportPerVisit} por visita y por empleada (boletos).`,
    `- Productos: se estiman $ ${profile.productsPricePerFourHours} cada 4 horas de servicio, redondeado al múltiplo de $ ${profile.productsStep} más cercano (mínimo $ ${profile.productsStep}); recargo opcional de ${percent(profile.productMarginPercent)} sobre los productos (los nuevos van a costo).`,
    `- Precio: el total mensual del servicio sin IVA sube al próximo múltiplo de $ ${profile.priceStep} (menos de $ ${profile.priceStep} más) ajustando el recargo, y el precio por hora se da redondeado a pesos. Lo hacen los cálculos: citá sus importes.`,
    `- Aportes BPS: patronales ${percent(profile.employerBpsPercent)}, personales ${percent(profile.personalBpsPercent)}.`,
    `- Presupuesto nuevo por defecto: ${defaults.employees} ${defaults.employees === 1 ? "empleada" : "empleadas"} (si no dicen cuántas), hora nominal $ ${defaults.nominalHour}, margen sobre precio ${percent(defaults.priceMarginPercent)} (recargo sobre costo ${percent(defaults.revenuePercent)}), incidencia ${percent(defaults.incidencePercent)}, aportes patronales ${percent(defaults.companyPercent)} y personales ${percent(defaults.personalPercent)}, licencia ${percent(defaults.leavePercent)} de la mano de obra y gastos generales $ ${defaults.overheadPerHour} por hora (contador, Biller, supervisión, deudas del BPS). La hora nominal, la licencia y los gastos generales son los de Configuración → Presupuestos, de donde parten los cálculos.`,
    "- Un presupuesto guardado sin licencia ni gastos generales (null) es anterior a ellos: su precio no los cubre. Sumarlos (leave_contribution, overhead_per_hour) sube el precio con la misma ganancia; solo si lo piden.",
    `- Porcentajes de ganancia (ganancia = precio sin IVA − costo − IRAE): margen sobre precio = ganancia ÷ precio sin IVA (price_margin); recargo sobre costo = ganancia ÷ costo (revenue_percent). "Margen" a secas, o sin aclarar, es margen sobre precio. Usá revenue_percent solo si piden recargo, markup o "sobre el costo". Al informar, nombrá siempre los dos ("margen sobre precio 20,1 % · recargo sobre costo 26,1 %", de margins en el cálculo): nunca "margen" a secas.`,
    `- Aviso de margen bajo, por el margen sobre precio de cada opción (Configuración → Presupuestos): menos de ${percent(profile.marginThresholds.low)} es margen bajo (amarillo), menos de ${percent(profile.marginThresholds.veryLow)} muy bajo (naranja) y menos de ${percent(profile.marginThresholds.critical)} crítico (rojo). Si margins trae warning, decilo en la respuesta con su texto antes de proponer guardar. Solo avisa: no impide guardar ni publicar.`,
    `- ${profile.payrollInArrears}`,
    `- Zona horaria: ${profile.timeZone}. Firma de los correos: ${profile.signature}.`,
  ].join("\n");
};
