import {
  CHANGEABLE_FIELDS,
  getCalculationAmounts,
  getStoredOptionAmounts,
  type BudgetCalculation,
  type BudgetOptionRow,
} from "@/lib/agent/budget-calculation";
import { describeLineChange, isLineField } from "@/lib/agent/budget-line-diff";
import { storedOptionProfit } from "@/lib/agent/budget-profit";
import type { ProposalChange, ProposalSummary, ProposalValue, StoredOptionPrice } from "@/lib/agent/proposals";
import { hasBse } from "@/lib/budget-bse";
import { hasIrae } from "@/lib/budget-irae";
import { readBudgetExtras, sumBudgetExtras } from "@/lib/budget-extras";
import { productsCostOf } from "@/lib/budget-lines";
import { hasBudgetValue } from "@/lib/budget-real-cost";
import { MARGIN_MODE_LABELS, readMarginMode } from "@/lib/budget-margin";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Piezas del resumen que muestra la tarjeta de una propuesta: qué cambia,
// los precios guardados y los avisos. Puro.
export type ProposalBudget = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  userId: string;
  updatedAt: Date;
  budgetOptions: (BudgetOptionRow & { _count?: { sourcedJobs: number } })[];
  budgetCategory: { id: string }[];
  officialBudget: { id: string; status: string; currentVersion: number } | null;
};

export const FIELD_LABELS: Record<"name" | "description" | (typeof CHANGEABLE_FIELDS)[number], string> = {
  name: "Nombre",
  description: "Descripción",
  visits: "Visitas",
  visit_type: "Frecuencia",
  hours_per_visit: "Horas por visita",
  employees: "Empleadas",
  nominal_hour: "Hora nominal",
  team: "Otras líneas del equipo",
  revenue_percent: "Recargo sobre costo",
  products_price: "Productos",
  product_items: "Productos",
  products_revenue_percent: "Recargo sobre productos",
  transportation_cost: "Transporte",
  transport_items: "Transporte",
  extras: "Extras",
  bse_contribution: "BSE (%)",
  irae_percent: "IRAE (%)",
  iva: "IVA",
  incidence_enabled: "Incidencia",
  company_enabled: "Aportes patronales",
  personal_enabled: "Aportes personales",
  incidence_contribution: "Incidencia (%)",
  company_contribution: "Aportes patronales (%)",
  personal_contribution: "Aportes personales (%)",
  leave_contribution: "Licencia (%)",
  overhead_per_hour: "Gastos generales ($/h)",
  margin_mode: "Calcular por",
};

const DIFF_FIELDS = ["name", "description", ...CHANGEABLE_FIELDS] as const;

// Una descripción vacía y una ausente son lo mismo. Los extras van como texto
// ("2 extras · $ 3.000"), un BSE o un IRAE null es "sin calcular" y una
// licencia o unos gastos generales null, "sin sumar".
const comparable = (field: (typeof DIFF_FIELDS)[number], value: unknown): ProposalValue => {
  if (field === "extras") return describeExtras(value);
  if (field === "margin_mode") return MARGIN_MODE_LABELS[readMarginMode(value)];
  if (field === "bse_contribution" && !hasBse(value)) return "sin calcular";
  if (field === "irae_percent" && !hasIrae(value)) return "sin calcular";
  if ((field === "leave_contribution" || field === "overhead_per_hour") && !hasBudgetValue(value)) return "sin sumar";
  return value === undefined || value === "" ? null : (value as ProposalValue);
};

const describeExtras = (value: unknown) => {
  const extras = readBudgetExtras(value);
  if (!extras.length) return "sin extras";
  const total = sumBudgetExtras(extras).toLocaleString("es-UY", { maximumFractionDigits: 2 });
  return `${extras.map((extra) => extra.name).join(", ")} · $ ${total}`;
};

// El monto suelto de transporte o productos, con una lista en algún lado, es su
// suma: el cambio lo cuentan las líneas.
const LINES_OF = { transportation_cost: "transport_items", products_price: "product_items" } as const;

const isLineSum = (field: string, ...sides: BudgetFormValues[]) =>
  field in LINES_OF && sides.some((values) => Array.isArray(values[LINES_OF[field as keyof typeof LINES_OF]]));

export const describeChanges = (before: BudgetFormValues, after: BudgetFormValues): ProposalChange[] =>
  DIFF_FIELDS.flatMap((field) => {
    if (isLineField(field)) return describeLineChange(field, before, after) ?? [];
    if (isLineSum(field, before, after)) return [];
    const from = comparable(field, before[field]);
    const to = comparable(field, after[field]);
    return from === to ? [] : [{ field, label: FIELD_LABELS[field], before: from, after: to }];
  });

type StoredOption = { has_products: boolean; price: number; iva: number };

// Con los insumos de la opción se puede calcular su ganancia; una lectura que
// trae solo los precios la deja en null.
const hasInputs = (option: StoredOption): option is BudgetOptionRow => "hours_per_visit" in option;

// Las opciones guardadas, sin productos primero: son los precios vigentes.
export const getStoredPrices = (budget: { budgetOptions: StoredOption[] }): StoredOptionPrice[] =>
  [...budget.budgetOptions]
    .sort((a, b) => Number(a.has_products) - Number(b.has_products))
    .map((option) => {
      const [net, iva, final] = getStoredOptionAmounts([option]);
      const profit = hasInputs(option) ? storedOptionProfit(option, net) : null;
      return { hasProducts: option.has_products, net, iva, final, profit };
    });

// Los importes que una propuesta deja citar: exactamente los de su tarjeta
// (precios guardados, antes y después).
export const getSummaryAmounts = (summary: ProposalSummary) => [
  ...summary.stored.flatMap((option) => [option.net, option.iva, option.final]),
  ...(summary.before ? getCalculationAmounts(summary.before) : []),
  ...(summary.after ? getCalculationAmounts(summary.after) : []),
];

// Un precio guardado que no sale de sus propios insumos (constantes viejas).
export const hasPriceDrift = (budget: ProposalBudget, calculation: BudgetCalculation) =>
  budget.budgetOptions.some((option) => {
    const expected = option.has_products
      ? calculation.withProducts?.final
      : calculation.withoutProducts.final;
    return expected === undefined || Math.abs(Number(option.price) - expected) > 0.5;
  });

// updateBudget borra y recrea las opciones: un trabajo que apuntaba a una
// queda sin esa opción (SET NULL) y sigue con su copia de precios. Sin
// trabajos vinculados no se avisa: los ids nuevos no cambian nada a la vista.
export const recreatedOptionsWarning = (budget: ProposalBudget) => {
  const linked = budget.budgetOptions.reduce(
    (total, option) => total + (option._count?.sourcedJobs ?? 0),
    0
  );
  if (!linked) return null;
  const jobs =
    linked === 1
      ? "1 trabajo vinculado a una opción pierde ese vínculo y conserva"
      : `${linked} trabajos vinculados a una opción pierden ese vínculo y conservan`;
  return `Guardar recrea las opciones con ids nuevos: ${jobs} su copia de precios.`;
};

export const officialVersionWarning = ({ officialBudget: official }: ProposalBudget) =>
  official?.status === "ACTIVE"
    ? `Publica automáticamente la versión oficial ${official.currentVersion + 1} (hoy rige la ${official.currentVersion}): el precio de lista cambia al confirmar.`
    : null;

// Solo se avisa lo que se pierde: agregar la opción con productos ya se ve en
// los cambios.
export const productsWarning = (before: BudgetFormValues, after: BudgetFormValues) =>
  productsCostOf(before) > 0 && productsCostOf(after) === 0 ? "Se elimina la opción con productos." : null;

export const onlyText = (warnings: (string | null)[]) =>
  warnings.filter((warning): warning is string => Boolean(warning));
