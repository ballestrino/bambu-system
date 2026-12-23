import {
  formatBudgetDecimal,
  formatBudgetMoney,
  formatBudgetNumber,
} from "@/components/budgets/create-budget/budget-summary-model";
import type { GeneratorBudgetListItem } from "@/components/budgets/interfaces/generator-budget";
import {
  DEFAULT_MARGIN_THRESHOLDS,
  formatMarginPercent,
  marginLevel,
  marginWarning,
  type MarginThresholds,
} from "@/lib/budget-margin-level";
import { listTeamLines, teamMonthlyHours, teamPeople } from "@/lib/budget-team";

type ListOption = GeneratorBudgetListItem["budgetOptions"][number];

const dateFormat = new Intl.DateTimeFormat("es-UY", { day: "numeric", month: "short", year: "numeric" });

// El precio guardado es el final con IVA: la lista muestra el neto.
const netPrice = (option: ListOption) => option.price / (1 + (option.iva || 0) / 100);

const serviceLabel = (option: ListOption) => {
  if (option.visit_type === "week") {
    return `${formatBudgetNumber(option.visits)} ${option.visits === 1 ? "vez" : "veces"} por semana · ${formatBudgetNumber(option.hours_per_visit)} hs`;
  }
  if (option.visit_type === "month") return `${formatBudgetNumber(option.visits)} por mes · ${formatBudgetNumber(option.hours_per_visit)} hs`;
  return `${formatBudgetNumber(option.visits)} días al mes · ${formatBudgetNumber(option.hours_per_visit)} hs`;
};

// Frecuencia y horas son las del equipo principal: si hay más líneas, se
// nombra la primera. "3 personas · con Vidriero y 1 más"
const peopleLabel = (option: ListOption) => {
  const people = teamPeople(option);
  const [first, ...others] = listTeamLines(option).filter((line) => !line.isMain);
  const added = first ? ` · con ${first.role}${others.length ? ` y ${others.length} más` : ""}` : "";
  return `${people} ${people === 1 ? "persona" : "personas"}${added}`;
};

// Los porcentajes guardados de una opción: margen sobre precio (el que se
// pinta) y recargo sobre costo. Sin calcular todavía, "—".
const optionMargin = (option: ListOption | undefined, thresholds: MarginThresholds) => {
  if (!option || option.price_margin === null) return null;
  const warning = marginWarning(option.price_margin, thresholds);
  return {
    level: marginLevel(option.price_margin, thresholds),
    priceMargin: formatMarginPercent(option.price_margin),
    costMarkup: option.cost_markup === null ? null : formatMarginPercent(option.cost_markup),
    title: [
      `Margen sobre precio ${formatMarginPercent(option.price_margin, 2)}`,
      option.cost_markup === null ? null : `recargo sobre costo ${formatMarginPercent(option.cost_markup, 2)}`,
      warning?.label ?? null,
    ].filter(Boolean).join(" · "),
  };
};

export type BudgetRowMargin = NonNullable<ReturnType<typeof optionMargin>>;

export const buildBudgetRow = (budget: GeneratorBudgetListItem, thresholds: MarginThresholds = DEFAULT_MARGIN_THRESHOLDS) => {
  // Un presupuesto recién guardado entra a la lista sin sus opciones hasta que
  // la lista se vuelve a leer.
  const options = budget.budgetOptions ?? [];
  const base = options.find((option) => !option.has_products) ?? options[0];
  const withProducts = options.find((option) => option.has_products);
  const hours = base ? teamMonthlyHours(base) : 0;

  return {
    categories: budget.budgetCategory ?? [],
    description: budget.description,
    hourly: base && hours > 0 ? `$ ${formatBudgetDecimal(netPrice(base) / hours)}` : "—",
    id: budget.id,
    margin: optionMargin(base, thresholds),
    productsMargin: withProducts && withProducts !== base ? optionMargin(withProducts, thresholds) : null,
    name: budget.name,
    official: budget.officialBudget ?? null,
    people: base ? peopleLabel(base) : "",
    price: base ? formatBudgetMoney(netPrice(base)) : "—",
    productsPrice: withProducts && withProducts !== base ? formatBudgetMoney(netPrice(withProducts)) : null,
    service: base ? serviceLabel(base) : "Sin opciones",
    slug: budget.slug,
    updated: dateFormat.format(new Date(budget.updatedAt)),
  };
};

export type BudgetRow = ReturnType<typeof buildBudgetRow>;
