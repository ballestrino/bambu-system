import "dotenv/config";

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { PrismaClient } from "@prisma/client";

import { resolveBillerConfig } from "../lib/billing/biller-config";
import { createBillerGet, createBillerGetText, defaultHttpDeps } from "../lib/billing/biller-http";
import { createBillerIssuer, type BillerIssuer } from "../lib/billing/biller-issue";
import { createBillerReader } from "../lib/billing/biller-read";
import { addBillingMonths, getLookupCreationWindow, parseBillingPeriod } from "../lib/billing/billing-month";
import { summarizeBillingMonth } from "../lib/billing/billing-summary";
import { getCreditBlocker, planCreditNote } from "../lib/billing/credit-note-plan";
import { runCreditNoteIssue } from "../lib/billing/credit-note-run";
import { createRepeatDraft } from "../lib/billing/draft-store";
import { updateDraftInvoice } from "../lib/billing/draft-update";
import { hasIvaMinimoItems } from "../lib/billing/invoice-defaults";
import { readStoredItems, readStoredReceiver } from "../lib/billing/invoice-json";
import { toBillerInvoiceRecord } from "../lib/billing/invoice-mapping";
import { createInvoiceSyncStore } from "../lib/billing/invoice-store";
import { syncBillerPeriod } from "../lib/billing/invoice-sync-core";
import { getItemsSubtotal, getItemsTotal } from "../lib/billing/invoice-totals";
import { claimBatchIssue } from "../lib/billing/issue-claim";
import { getIssueDay } from "../lib/billing/issue-payload";
import { runBatchIssue } from "../lib/billing/issue-run";
import { createIssueRunStore } from "../lib/billing/issue-store";
import { emptyNewInvoiceItem, newInvoiceDefaults } from "../lib/billing/new-invoice";
import { createNewInvoiceRunStore, runNewInvoiceIssue } from "../lib/billing/new-invoice-run";
import { claimNewInvoiceIssue } from "../lib/billing/new-invoice-store";

// Smoke de la 56 (régimen general) contra Biller test y una COPIA de
// producción (rama de Neon): repite noviembre (IVA mínimo) en diciembre y
// comprueba que todo pasó a 22 % con el mismo precio sin IVA; el freno con un
// borrador viejo del 16 (sin llamar a Biller); emite un e-Ticket repetido a
// consumidor final y una e-Factura nueva al RUT de prueba de DGI (sin `cae`),
// espera el estado ante DGI y baja los PDF; la nota de crédito de diciembre
// sale y la de noviembre queda bloqueada. Se niega a correr en producción.
// Uso: DATABASE_URL=<rama> pnpm exec tsx scripts/smoke-billing-regime.ts <carpeta de los PDF>
const PRODUCTION_HOST = "ep-billowing-paper";
const host = new URL(process.env.DATABASE_URL ?? "postgres://sin-base").hostname;
if (host.includes(PRODUCTION_HOST)) throw new Error("Este smoke escribe: no corre contra producción");
const config = resolveBillerConfig({ BILLER_BASE_URL: process.env.BILLER_BASE_URL, BILLER_SUCURSAL: process.env.BILLER_SUCURSAL, BILLER_TOKEN: process.env.BILLER_TOKEN });
if (config.environment !== "test") throw new Error("El smoke corre solo contra Biller test");

const db = new PrismaClient();
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const reader = createBillerReader(createBillerGet(config));
const sync = (month: Date) => syncBillerPeriod(month, { now: new Date(), reader, store: createInvoiceSyncStore(db) });
// Lo que sale hacia Biller, para ver que ningún pedido lleva `cae`.
const sent: Record<string, unknown>[] = [];
const issuer = createBillerIssuer(config, {
  ...defaultHttpDeps,
  fetch: async (url, init) => {
    sent.push(JSON.parse(String(init?.body)));
    return defaultHttpDeps.fetch(url, init);
  },
});
const findByInternalNumber = (internal: string) => reader.findByInternalNumber(internal, getLookupCreationWindow(new Date()));
const deps = { findByInternalNumber, issuer, now: () => new Date(), sleep };

// Deja marcada solo `keep` en el lote y lo emite como "Emitir 1".
const issueOnly = async (batchId: string, keep: string, runIssuer: BillerIssuer = issuer) => {
  for (const row of await db.invoice.findMany({ where: { batchId, status: "DRAFT" }, select: { id: true, selected: true, updatedAt: true } })) {
    if (row.selected !== (row.id === keep)) await updateDraftInvoice(db, { invoiceId: row.id, selected: row.id === keep, updatedAt: row.updatedAt.toISOString() });
  }
  const [batch, mine] = await Promise.all([
    db.invoiceBatch.findUniqueOrThrow({ where: { id: batchId }, select: { updatedAt: true } }),
    db.invoice.findUniqueOrThrow({ where: { id: keep }, select: { total: true } }),
  ]);
  const claim = await claimBatchIssue(db, { batchId, count: 1, total: Number(mine.total), updatedAt: batch.updatedAt.toISOString() }, new Date());
  if (!("ok" in claim) || !claim.ok) return claim;
  return runBatchIssue(batchId, { ...deps, issuer: runIssuer, store: createIssueRunStore(db) });
};

const main = async () => {
  const outDir = process.argv[2];
  if (!outDir) throw new Error("Pasá la carpeta para los PDF");
  mkdirSync(outDir, { recursive: true });
  const november = parseBillingPeriod("2026-11")!;
  const december = parseBillingPeriod("2026-12")!;
  const today = getIssueDay(new Date()).toISOString().slice(0, 10);
  console.log(`Base: ${host} · Biller ${config.environment} · hoy ${today}`);
  const admin = await db.user.findFirstOrThrow({ where: { role: "ADMIN" }, select: { id: true } });

  // 1. Repetir noviembre en diciembre (como el botón: copia los dos meses de Biller test).
  await sync(december);
  await sync(addBillingMonths(december, -1));
  const repeat = await createRepeatDraft(db, { period: december, userId: admin.id });
  if (!("batchId" in repeat)) throw new Error("No se pudo repetir noviembre");
  const rows = await db.invoice.findMany({ where: { batchId: repeat.batchId }, select: { cfeType: true, id: true, items: true, receiver: true, selected: true, sourceInvoice: { select: { items: true } }, total: true } });
  let converted = 0;
  let addedTax = 0;
  for (const row of rows) {
    const items = readStoredItems(row.items) ?? [];
    const before = readStoredItems(row.sourceInvoice?.items) ?? [];
    if (hasIvaMinimoItems(items)) throw new Error(`Quedó un 16 en ${row.id}`);
    if (getItemsSubtotal(items) !== getItemsSubtotal(before)) throw new Error(`Cambió el precio sin IVA de ${row.id}`);
    if (Math.abs(Number(row.total) - getItemsTotal(items)) > 0.01) throw new Error(`Total mal guardado en ${row.id}`);
    if (hasIvaMinimoItems(before)) {
      converted += 1;
      if (row.selected) addedTax += getItemsTotal(items) - getItemsSubtotal(items);
    }
  }
  console.log(`Diciembre: ${rows.length} filas, ${converted} pasaron del 16 al 3 · IVA de las marcadas $ ${addedTax.toFixed(2)}`);

  // 2. El freno: un borrador viejo de noviembre con el 16 no llega a Biller.
  const legacy = await db.invoice.findFirst({ where: { batch: { period: november, status: "DRAFT" }, status: "DRAFT" }, select: { batchId: true, id: true, items: true } });
  if (legacy?.batchId && hasIvaMinimoItems(readStoredItems(legacy.items))) {
    const never: BillerIssuer = { issue: async () => { throw new Error("No tenía que llamar a Biller"); } };
    console.log("Borrador viejo con el 16:", await issueOnly(legacy.batchId, legacy.id, never));
    console.log("Queda:", await db.invoice.findUniqueOrThrow({ where: { id: legacy.id }, select: { error: true, status: true } }));
  }

  // 3. Un e-Ticket repetido a consumidor final (sin correos) y una e-Factura nueva.
  const ticket = rows.find((row) => row.cfeType === 101 && !readStoredReceiver(row.receiver) && row.selected);
  if (!ticket) throw new Error("No hay un e-Ticket a consumidor final marcado en diciembre");
  console.log("e-Ticket de diciembre:", await issueOnly(repeat.batchId, ticket.id));
  const form = { ...newInvoiceDefaults(today, 3), address: "Daniel Fernández Crespo 1534", city: "Montevideo", department: "Montevideo",
    document: "219667740019", name: "DGI RUC PRUEBA CEDE", items: [{ ...emptyNewInvoiceItem(3), concepto: "Limpieza de oficina diciembre 2026", precio: "10000" }] };
  const requestId = crypto.randomUUID().replace(/-/g, "");
  const claim = await claimNewInvoiceIssue(db, { form, month: today.slice(0, 7), requestId }, admin.id, new Date(), today);
  if (claim.kind !== "claimed") throw new Error(`e-Factura nueva: ${JSON.stringify(claim)}`);
  console.log("e-Factura nueva:", await runNewInvoiceIssue(claim.invoiceId, { ...deps, store: createNewInvoiceRunStore(db) }));
  console.log("Pedidos a Biller con cae:", sent.filter((body) => "cae" in body).length, "de", sent.length);

  const issued = await db.invoice.findMany({ where: { id: { in: [ticket.id, claim.invoiceId] } }, select: { billerId: true, cfeType: true, id: true } });
  let details = await Promise.all(issued.map((row) => reader.getInvoiceDetail(row.billerId!)));
  for (let round = 0; round < 30 && details.some((detail) => /pendiente/i.test(detail.estado ?? "")); round += 1) {
    await sleep(20_000);
    details = await Promise.all(issued.map((row) => reader.getInvoiceDetail(row.billerId!)));
  }
  console.table(details.map((d) => ({ cfe: `${d.tipo_comprobante} ${d.serie} ${d.numero}`, total: d.total, estado: d.estado })));
  const getText = createBillerGetText(config);
  for (const row of issued) {
    const pdf = Buffer.from((await getText("/v2/comprobantes/pdf", { id: row.billerId! })).trim().replace(/^"|"$/g, ""), "base64");
    writeFileSync(join(outDir, `cfe-${row.cfeType}-${row.billerId}.pdf`), pdf);
  }

  // 4. Nota de crédito: la de la e-Factura de diciembre (22 %) sale; la de noviembre (16) no.
  const efactura = details.find((detail) => detail.tipo_comprobante === 111)!;
  const record = toBillerInvoiceRecord(efactura, efactura);
  const plan = planCreditNote({ ...record, items: record.detail?.items ?? null, total: Number(record.total) }, [], { mode: "full" });
  if (!plan.ok) throw new Error(plan.error);
  const note = { cfeType: plan.cfeType, currency: record.currency, internalNumber: `SMOKE56-${Date.now().toString(36)}`, items: plan.items, paymentForm: 1,
    reason: "Prueba del régimen general", receiver: record.receiver,
    reference: { billerId: record.billerId, cfeType: record.cfeType, issueDate: record.issueDate, number: record.number, series: record.series } };
  console.log(`Nota de la e-Factura (total ${plan.total}):`, await runCreditNoteIssue("n56", { ...deps, store: { load: async () => note, save: async () => undefined } }));
  const old = await db.invoice.findFirstOrThrow({ where: { cfeType: 111, issueDate: { gte: november, lt: december }, status: "ACCEPTED" }, select: { billerId: true, cfeType: true, items: true, number: true, status: true, total: true } });
  console.log("Nota de una de noviembre:", getCreditBlocker({ ...old, items: readStoredItems(old.items), total: Number(old.total) }, []));

  // 5. El resumen: noviembre igual en las tres cifras; diciembre con IVA.
  for (const [name, start] of [["noviembre", november], ["diciembre", december]] as const) {
    const month = await db.invoice.findMany({ where: { issueDate: { gte: start, lt: addBillingMonths(start, 1) } }, select: { cfeType: true, currency: true, items: true, status: true, total: true } });
    const { net, tax, total, withoutItemsCount } = summarizeBillingMonth(month);
    console.log(`Resumen de ${name}: sin IVA ${net} · IVA ${tax} · total ${total} · sin líneas ${withoutItemsCount}`);
  }
};

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
