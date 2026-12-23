import {
  calculateBudgetTotals,
  type BudgetCalculationValues,
} from "@/lib/budget-calculations";
import { marginsFromTotals } from "@/lib/budget-margin";
import { formatMarginPair } from "@/lib/budget-margin-level";
import { hasExtraTeam } from "@/lib/budget-team";

export const formatBudgetMoney = (amount: number) =>
  `$ ${Math.round(amount).toLocaleString("es-UY")}`;

export const formatBudgetDecimal = (amount: number) =>
  amount.toLocaleString("es-UY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatBudgetNumber = (amount: number, digits = 2) =>
  amount.toLocaleString("es-UY", { maximumFractionDigits: digits });

export type BudgetSummaryTone = "normal" | "total" | "gain" | "final";

// El IRAE en la barra de la composición del precio.
export const IRAE_SEGMENT_CLASS = "bg-[#d9b9a3] dark:bg-[#5e4636]";
// Los gastos generales en la misma barra.
export const OVERHEAD_SEGMENT_CLASS = "bg-[#b9b08f] dark:bg-[#5a5539]";

export type BudgetSummaryRow = {
  hint?: string;
  key: string;
  label: string;
  tone: BudgetSummaryTone;
  value: string;
};

export type BudgetSummarySegment = {
  amount: number;
  colorClass: string;
  key: string;
  label: string;
  pct: string;
};

// Extras y transporte tal como se van escribiendo: con monto, aunque todavía no
// tengan nombre.
const listAmounts = (value: unknown, key: string, unnamed: string) =>
  (Array.isArray(value) ? value : []).flatMap((item, index) => {
    const extra = (item ?? {}) as { amount?: unknown; name?: unknown };
    const amount = Number(extra.amount);
    if (!Number.isFinite(amount) || amount <= 0) return [];
    const name = typeof extra.name === "string" && extra.name.trim() ? extra.name.trim() : unnamed;
    return [{ amount, key: `${key}-${index}`, name }];
  });

// El resumen del creador sale del mismo cálculo que guarda la acción.
export const buildBudgetSummary = (values: BudgetCalculationValues, withProducts: boolean) => {
  const totals = calculateBudgetTotals(values);
  const revenuePct = Number(values.revenue_percent) || 0;
  // Margen sobre precio y recargo sobre costo de cada opción.
  const optionMargins = marginsFromTotals(totals);
  const margins = (withProducts ? optionMargins.withProducts : null) ?? optionMargins.service;
  const ivaPct = Number(values.iva) || 22;
  const price = withProducts ? totals.totalPreTaxWithProducts : totals.priceNoTaxService;
  const iva = withProducts ? totals.totalIvaWithProducts : totals.ivaAmountService;
  // El IRAE va arriba del costo y la ganancia: es su % del precio sin IVA.
  const irae = withProducts ? totals.totalIraeWithProducts : totals.iraeAmountService;
  // Costo y ganancia de los productos: su IRAE va en el tramo del IRAE.
  const productsTotal = withProducts ? totals.products + totals.revenueAmountProducts : 0;
  const hourlyRate = totals.totalHours > 0 ? totals.laborCost / totals.totalHours : 0;
  const transportLines = listAmounts(values.transport_items, "transport", "Transporte sin nombre");
  const row = (key: string, label: string, amount: string, tone: BudgetSummaryTone = "normal", hint?: string): BudgetSummaryRow => ({
    hint,
    key,
    label,
    tone,
    value: amount,
  });

  const rows: BudgetSummaryRow[] = [
    row(
      "labor",
      "Mano de obra",
      formatBudgetMoney(totals.laborCost),
      "normal",
      `${formatBudgetNumber(totals.totalHours)} hs × ${formatBudgetMoney(hourlyRate)}${hasExtraTeam(values.team) ? " promedio" : ""}`
    ),
    row("contributions", "Aportes y cargas", formatBudgetMoney(totals.totalContribsExtra)),
    ...(transportLines.length > 1
        ? transportLines.map((line) => row(line.key, line.name, formatBudgetMoney(line.amount), "normal", "transporte"))
        : [row("transport", "Transporte", formatBudgetMoney(totals.transport))]),
    ...(totals.overheadCost > 0
        ? [row("overhead", "Gastos generales", formatBudgetMoney(totals.overheadCost), "normal", `$ ${formatBudgetNumber(totals.overheadPerHour)} por hora`)]
        : []),
    ...listAmounts(values.extras, "extra", "Extra sin nombre").map((extra) => row(extra.key, extra.name, formatBudgetMoney(extra.amount), "normal", "extra")),
  ];
  if (withProducts) rows.push(row("products", "Productos", formatBudgetMoney(totals.products)));
  rows.push(row("cost", "Costo base", formatBudgetMoney(totals.costBasisNoProducts + (withProducts ? totals.products : 0)), "total"));
  rows.push(row("gain", withProducts ? "Ganancia del servicio" : "Ganancia", `+ ${formatBudgetMoney(totals.revenueAmountService)}`, "gain", formatMarginPair(margins)));
  if (withProducts && totals.revenueAmountProducts > 0) {
    rows.push(row("product-gain", "Ganancia de productos", `+ ${formatBudgetMoney(totals.revenueAmountProducts)}`, "gain", `${formatBudgetNumber(totals.productRevenuePct)}% sobre los productos`));
  }
  if (irae > 0) rows.push(row("irae", "IRAE", `+ ${formatBudgetMoney(irae)}`, "normal", `${formatBudgetNumber(totals.iraePercent)}% del precio`));
  rows.push(row("price", "Precio sin IVA", formatBudgetMoney(price), "total"));
  rows.push(row("iva", "IVA", formatBudgetMoney(iva), "normal", `${formatBudgetNumber(ivaPct)}%`));
  rows.push(row("final", "Precio con IVA", formatBudgetMoney(price + iva), "final"));

  const parts = [
    { amount: totals.laborCost, colorClass: "bg-ops-bamboo-strong", key: "labor", label: "Mano de obra" },
    { amount: totals.totalContribsExtra, colorClass: "bg-ops-bamboo", key: "contributions", label: "Aportes" },
    { amount: totals.transport + totals.extrasCost, colorClass: "bg-ops-amber", key: "transport", label: "Transporte y extras" },
    { amount: totals.overheadCost, colorClass: OVERHEAD_SEGMENT_CLASS, key: "overhead", label: "Gastos generales" },
    { amount: productsTotal, colorClass: "bg-[#7d93b8]", key: "products", label: "Productos" },
    { amount: totals.revenueAmountService, colorClass: "bg-[#c9e2cd] dark:bg-[#3c5038]", key: "gain", label: "Ganancia" },
    { amount: irae, colorClass: IRAE_SEGMENT_CLASS, key: "irae", label: "IRAE" },
  ].filter((part) => part.amount > 0);
  const segments: BudgetSummarySegment[] = parts.map((part) => ({
    ...part,
    pct: price > 0 ? `${Math.round((part.amount / price) * 100)}%` : "0%",
  }));

  return {
    gain: totals.revenueAmountService + (withProducts ? totals.revenueAmountProducts : 0),
    hasProducts: totals.products > 0,
    hourly: withProducts ? totals.hourlyPriceNoTaxWithProducts : totals.hourlyPriceNoTaxService,
    irae,
    ivaPct,
    price,
    priceWithIva: price + iva,
    productsPrice: totals.totalPreTaxWithProducts,
    margins,
    optionMargins,
    revenuePct,
    rows,
    segments,
    totalHours: totals.totalHours,
  };
};

export type BudgetSummary = ReturnType<typeof buildBudgetSummary>;
