import type { InvoiceStatus } from "@prisma/client";

import { readStoredItems } from "@/lib/billing/invoice-json";
import { classifyCfe } from "@/lib/billing/invoice-mapping";
import { getItemsSubtotal } from "@/lib/billing/invoice-totals";

export type SummaryInvoice = {
  cfeType: number;
  currency: string;
  // Las líneas guardadas (Json): de ahí sale el importe sin IVA.
  items?: unknown;
  status: InvoiceStatus;
  total: number | string | { toString(): string };
};

export type BillingMonthSummary = {
  creditNoteCount: number;
  // Con IVA, como los informa Biller.
  creditNotesTotal: number;
  debitNoteCount: number;
  invoiceCount: number;
  invoicesByType: { eFactura: number; eTicket: number; other: number };
  invoicesTotal: number;
  // Facturado sin IVA (facturas y notas de débito menos notas de crédito): la
  // cifra grande y la que se compara contra el mes anterior.
  net: number;
  otherCurrencyCount: number;
  pendingCount: number;
  rejectedCount: number;
  // IVA de lo facturado y el total con IVA (net + tax).
  tax: number;
  total: number;
  // Comprobantes sin líneas en la copia: cuentan con su total.
  withoutItemsCount: number;
};

const ISSUED_STATUSES = new Set<InvoiceStatus>(["ISSUED", "ACCEPTED", "UNKNOWN", "ISSUING"]);
const PENDING_STATUSES = new Set<InvoiceStatus>(["ISSUED", "UNKNOWN", "ISSUING"]);

const round = (amount: number) => Math.round(amount * 100) / 100;

// Lo emitido en un mes por fecha de emisión. Un borrador no cuenta; un
// rechazo de DGI no es un comprobante válido y va aparte. Desde el régimen
// general (56) el total de Biller trae IVA: el neto se cuenta sin IVA, desde
// las líneas. En los meses de IVA mínimo sin IVA, IVA (0) y total coinciden.
// Los importes son en pesos: otra moneda se cuenta en otherCurrencyCount.
export const summarizeBillingMonth = (invoices: SummaryInvoice[]): BillingMonthSummary => {
  const summary: BillingMonthSummary = {
    creditNoteCount: 0,
    creditNotesTotal: 0,
    debitNoteCount: 0,
    invoiceCount: 0,
    invoicesByType: { eFactura: 0, eTicket: 0, other: 0 },
    invoicesTotal: 0,
    net: 0,
    otherCurrencyCount: 0,
    pendingCount: 0,
    rejectedCount: 0,
    tax: 0,
    total: 0,
    withoutItemsCount: 0,
  };

  for (const invoice of invoices) {
    const kind = classifyCfe(invoice.cfeType);
    if (kind === "other" || invoice.status === "DRAFT") continue;
    if (invoice.status === "REJECTED") {
      summary.rejectedCount += 1;
      continue;
    }
    if (!ISSUED_STATUSES.has(invoice.status)) continue;
    if (PENDING_STATUSES.has(invoice.status)) summary.pendingCount += 1;

    const amount = Number(invoice.total.toString());
    const inPesos = invoice.currency === "UYU" && Number.isFinite(amount);
    if (!inPesos) summary.otherCurrencyCount += 1;
    const items = readStoredItems(invoice.items);
    if (!items?.length) summary.withoutItemsCount += 1;
    const sign = kind === "credit_note" ? -1 : 1;
    if (inPesos) {
      summary.net += sign * (items?.length ? getItemsSubtotal(items) : amount);
      summary.total += sign * amount;
    }

    if (kind === "invoice") {
      summary.invoiceCount += 1;
      const type = invoice.cfeType === 111 ? "eFactura" : invoice.cfeType === 101 ? "eTicket" : "other";
      summary.invoicesByType[type] += 1;
      if (inPesos) summary.invoicesTotal += amount;
    } else if (kind === "credit_note") {
      summary.creditNoteCount += 1;
      if (inPesos) summary.creditNotesTotal += amount;
    } else {
      summary.debitNoteCount += 1;
      if (inPesos) summary.invoicesTotal += amount;
    }
  }

  summary.invoicesTotal = round(summary.invoicesTotal);
  summary.creditNotesTotal = round(summary.creditNotesTotal);
  summary.net = round(summary.net);
  summary.total = round(summary.total);
  summary.tax = round(summary.total - summary.net);
  return summary;
};

export const compareBillingMonths = (current: BillingMonthSummary, previous: BillingMonthSummary) => ({
  ...current,
  previous: { invoiceCount: previous.invoiceCount, net: previous.net },
  delta: {
    invoiceCount: current.invoiceCount - previous.invoiceCount,
    net: round(current.net - previous.net),
  },
});

export type BillingMonthComparison = ReturnType<typeof compareBillingMonths>;
