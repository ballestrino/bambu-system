import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { getDraftRowChip, getRegimeTotals } from "../components/billing/billing-draft-model";
import { parseBillingPeriod } from "../lib/billing/billing-month";
import { toDraftRow } from "../lib/billing/billing-month-view";
import { compareBillingMonths, summarizeBillingMonth } from "../lib/billing/billing-summary";
import { getCreditBlocker, planCreditNote, type CreditableInvoice } from "../lib/billing/credit-note-plan";
import { describeSourceChanges } from "../lib/billing/draft-editor-diff";
import { buildRepeatDraft, type RepeatContext, type RepeatSource } from "../lib/billing/draft-repeat";
import { BEFORE_GENERAL_REGIME_ERROR, IVA_MINIMO_LINE_ERROR } from "../lib/billing/invoice-defaults";
import type { InvoiceItemPayload } from "../lib/billing/invoice-mapping";
import { buildIssuePlan, type IssueInput } from "../lib/billing/issue-payload";
import { getNewInvoiceProblems, newInvoiceDefaults } from "../lib/billing/new-invoice";
import { fillInvoiceFormInputSchema } from "../schemas/agent-invoice-form-tools";

// Feature 56: régimen general desde el 16/11/2026 (docs/billing-general-regime.md).
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");
const november = parseBillingPeriod("2026-11")!;
const december = parseBillingPeriod("2026-12")!;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

const line = (concepto: string, precio: number, indicador_facturacion = 16): InvoiceItemPayload => ({
  codigo: null, cantidad: 1, concepto, descripcion: null, precio, indicador_facturacion, unidad_medida: null,
});
const receiver = {
  tipo_documento: 2, documento: "219667740019", razon_social: "Hotel Costa", nombre_fantasia: null,
  sucursal: { direccion: null, ciudad: null, departamento: null, pais: "UY" },
};
const source = (id: string, items: InvoiceItemPayload[]): RepeatSource => ({
  adenda: null, billerId: Number(id.replace(/\D/g, "")), cfeType: 111, currency: "UYU", dueDate: day("2026-11-10"),
  id, issueDate: day("2026-11-03"), items, paymentForm: 2, receiver, receiverDocument: "219667740019", status: "ACCEPTED",
});
const context: RepeatContext = { annulledBy: new Map(), billedInTarget: new Map(), from: november, to: december };

// --- Repetir noviembre (IVA mínimo): cada línea del 16 pasa a 3 con el mismo
// precio sin IVA y el total sube el 22 %; lo que ya era 3 o 2 no cambia.
const sources = [
  source("s1", [line("Limpieza - noviembre 2026", 10000)]),
  source("s2", [line("Limpieza - noviembre 2026", 5000, 3), line("Productos - noviembre 2026", 1000, 2)]),
];
const [first, second] = buildRepeatDraft(sources, context);
assert.deepEqual(first.items.map((item) => [item.concepto, item.precio, item.indicador_facturacion]), [["Limpieza - diciembre 2026", 10000, 3]]);
assert.equal(first.total, 12200);
assert.deepEqual(second.items.map((item) => item.indicador_facturacion), [3, 2]);
assert.equal(second.total, 7200);
assert.equal(sources[0].items![0].indicador_facturacion, 16, "la de origen no se toca");

// --- La fila y el aviso: "Primer mes con IVA" con lo que suma de IVA; el
// editor lateral no cuenta el 16 → 3 como un cambio de una persona.
const draftInvoice = (id: string, items: InvoiceItemPayload[], total: number) => ({
  billerId: null, billerStatus: null, cfeType: 111, currency: "UYU", error: null, id, items, number: null,
  paymentForm: 2, receiver, selected: true, series: null, status: "DRAFT" as const, total, updatedAt: day("2026-12-01"),
});
const today = day("2026-12-01");
const rows = [
  toDraftRow(draftInvoice("d1", first.items, first.total), sources[0], context, today),
  toDraftRow(draftInvoice("d2", second.items, second.total), sources[1], context, today),
  toDraftRow(draftInvoice("d3", [line("Limpieza - noviembre 2026", 5915)], 5915), null, context, today),
];
assert.deepEqual(rows.map((row) => [row.regimeChange, row.ivaMinimo]), [[true, false], [false, false], [false, true]]);
assert.equal(rows[0].prevSubtotal, rows[0].subtotal);
assert.equal(rows[0].priceChanged, false);
assert.deepEqual(getRegimeTotals(rows), { changed: 1, ivaMinimo: 1, tax: 2200 });
assert.deepEqual(getRegimeTotals([{ ...rows[0], selected: false }]), { changed: 0, ivaMinimo: 0, tax: 0 });
assert.equal(getDraftRowChip(rows[2])?.label, "IVA mínimo");
const editorInvoice = { adenda: null, cfeType: 111, currency: "UYU", items: first.items, paymentForm: 2, purchaseOrder: null, receiver };
assert.deepEqual(describeSourceChanges(editorInvoice, sources[0], context), []);

// --- Freno antes de Biller: una línea del 16 y una fecha antes del 16/11.
const issueInput = (patch: Partial<IssueInput> = {}): IssueInput => ({
  adenda: null, cfeType: 111, currency: "UYU", dueDays: 10, internalNumber: "BAMBU-r", items: [line("Limpieza", 10000, 3)],
  paymentForm: 2, receiver, ...patch,
});
const issueError = (patch: Partial<IssueInput>, issueDate: Date) => {
  const plan = buildIssuePlan(issueInput(patch), issueDate);
  return plan.ok ? null : plan.error;
};
assert.equal(issueError({}, day("2026-11-16")), null, "desde el 16/11 inclusive");
assert.equal(issueError({}, day("2026-11-15")), BEFORE_GENERAL_REGIME_ERROR);
assert.equal(issueError({ items: [line("Limpieza", 10000), line("Extra", 500, 3)] }, day("2026-12-01")), IVA_MINIMO_LINE_ERROR);
const accepted = buildIssuePlan(issueInput(), day("2026-12-01"));
assert.ok(accepted.ok && !("cae" in accepted.payload) && accepted.payload.montos_brutos === 0);

// --- El formulario (Nueva factura y el editor lateral) dice lo mismo antes de guardar.
const form = { ...newInvoiceDefaults("2026-12-01", 3), cfeType: 101 as const, consumer: true };
const withItem = (indicador: number, issueDate = "2026-12-01") =>
  getNewInvoiceProblems({ ...form, issueDate, items: [{ ...form.items[0], concepto: "Limpieza", indicador, precio: "1000" }] }, "2026-12-01");
assert.deepEqual(withItem(3), []);
assert.match(withItem(16).join(" "), /IVA mínimo: pasalo a 22 %/);
assert.match(withItem(3, "2026-11-15").join(" "), /panel de Biller/);
assert.equal(fillInvoiceFormInputSchema.shape.items.unwrap().element.shape.indicador.safeParse(16).success, false);

// --- Nota de crédito: una factura emitida con IVA mínimo va al panel de Biller.
const issued = (items: InvoiceItemPayload[], total: number): CreditableInvoice => ({
  billerId: 51, cfeType: 111, items, number: 198, status: "ACCEPTED", total,
});
assert.match(getCreditBlocker(issued([line("Limpieza", 10000)], 10000), [])!, /IVA mínimo.*panel de Biller/);
assert.equal(planCreditNote(issued([line("Limpieza", 10000)], 10000), [], { mode: "full" }).ok, false);
const december22 = planCreditNote(issued([line("Limpieza", 10000, 3)], 12200), [], { mode: "full" });
assert.ok(december22.ok && december22.items[0].indicador_facturacion === 3 && december22.total === 12200);

// --- Resumen: sin IVA (lo que se compara), IVA y total. Noviembre (IVA
// mínimo) da lo mismo en las tres; una sin líneas cuenta con su total.
const novemberSummary = summarizeBillingMonth([
  { cfeType: 111, currency: "UYU", items: [line("Limpieza", 10000)], status: "ACCEPTED", total: "10000.00" },
  { cfeType: 112, currency: "UYU", items: [line("Limpieza", 1000)], status: "ACCEPTED", total: "1000.00" },
]);
assert.deepEqual([novemberSummary.net, novemberSummary.tax, novemberSummary.total], [9000, 0, 9000]);
const decemberSummary = summarizeBillingMonth([
  { cfeType: 111, currency: "UYU", items: [line("Limpieza", 10000, 3)], status: "ACCEPTED", total: "12200.00" },
  { cfeType: 101, currency: "UYU", items: [line("Hogar", 5000, 3), line("Productos", 1000, 2)], status: "ISSUED", total: "7200.00" },
  { cfeType: 102, currency: "UYU", items: [line("Hogar", 500, 3)], status: "ACCEPTED", total: "610.00" },
  { cfeType: 111, currency: "UYU", items: null, status: "ACCEPTED", total: "1220.00" },
  { cfeType: 111, currency: "UYU", items: [line("Rechazada", 9000, 3)], status: "REJECTED", total: "10980.00" },
]);
assert.deepEqual(
  [decemberSummary.net, decemberSummary.tax, decemberSummary.total, decemberSummary.withoutItemsCount],
  [16720, 3290, 20010, 1]
);
assert.equal(decemberSummary.invoicesTotal, 20620);
assert.deepEqual(compareBillingMonths(decemberSummary, novemberSummary).delta, { invoiceCount: 2, net: 7720 });

// --- Fuente: sin CAE especial ni indicador de la última emitida; el 16 no se ofrece.
for (const path of ["lib/billing/biller-config.ts", "lib/billing/biller-server.ts", "lib/billing/biller-issue.ts"]) {
  assert.doesNotMatch(read(path), /BILLER_CAE|config\.cae/, path);
}
for (const path of ["data/billing/new-invoice.ts", "lib/agent/context.ts", "lib/billing/agent-draft-store.ts"]) {
  assert.doesNotMatch(read(path), /getLastIndicator/, path);
}
assert.doesNotMatch(read("components/billing/new-invoice/new-invoice-items.tsx"), /\[16, /);
assert.match(read("components/billing/billing-page.tsx"), /draftAmount=\{getDraftTotals\(pending\)\.subtotal\}/);
assert.match(read("components/billing/billing-draft.tsx"), /<BillingRegimeNotice rows=\{draft\.rows\} \/>/);
// Pasar a 22 % en el editor lateral borra el "No salió" del intento anterior.
assert.match(read("lib/billing/draft-editor-store.ts"), /dueDays: null, error: null,/);
