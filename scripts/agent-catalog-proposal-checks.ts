import assert from "node:assert/strict";

import { changesLine, confirmLabel, proposalEyebrow, proposalFigure, receiptText } from "../components/agent/cards/proposal-copy";
import { formatMoney } from "../components/agent/format";
import { buildSavePackageProposal, buildSaveProductProposal } from "../lib/agent/catalog-proposals";
import { formatProposalsForPrompt } from "../lib/agent/proposal-context";
import type { ProductDto, ProductPackageDto } from "../lib/products/types";
import { isCatalogProposal, parseProposalPayload } from "../schemas/agent-proposals";
import { roundTrip } from "./agent-proposal-fixture";

// Panda propone crear y cambiar productos y paquetes, sin base ni modelo. Lo
// usa check:agent-proposals.
const product = (id: string, name: string, netPrice: number): ProductDto => ({
  id, name, presentation: "5 L", category: "Líquidos", supplier: "Prolimpio", supplierUrl: null, netPrice, ivaPercent: 22, priceCheckedAt: null, isDefault: true,
});
const [lavandina, jabon, archivado] = [product("p1", "Lavandina", 100), product("p2", "Jabón", 50), product("p9", "Cera vieja", 300)];
const products = [lavandina, jabon];
const kit: ProductPackageDto = {
  id: "k1", name: "Oficina chica", description: null, netTotal: 500, items: [{ quantity: 2, product: lavandina }, { quantity: 1, product: archivado }],
};
const catalog = { products, packages: [kit] };
const at = new Date("2026-12-23T12:00:00.000Z");

const noProduct = {
  productId: null, name: null, presentation: null, category: null, supplier: null, supplierUrl: null, price: null, priceIncludesIva: null, ivaPercent: null,
};
const saveProduct = (input: object, baseUpdatedAt: Date | null = null) =>
  buildSaveProductProposal({ baseUpdatedAt, input: { ...noProduct, ...input }, products });
const codeOf = (built: { ok: boolean; code?: string }) => (built.ok ? "ok" : built.code);

// --- A new product: a price said with IVA is stored without it, and without
// knowing which one it is nothing is proposed.
const created = saveProduct({ name: "Limpiavidrios", presentation: "500 ml", price: 122, priceIncludesIva: true });
assert.ok(created.ok);
assert.deepEqual(created.payload.values, {
  name: "Limpiavidrios", presentation: "500 ml", category: null, supplier: null, supplierUrl: null, netPrice: 100, ivaPercent: 22,
});
assert.deepEqual([created.payload.productId, created.summary.catalog?.net, created.summary.catalog?.gross], [null, 100, 122]);
assert.deepEqual(created.summary.catalog?.facts, [{ label: "Presentación", value: "500 ml" }]);
assert.equal(codeOf(saveProduct({ name: "Cera", price: 100 })), "missing_iva");
assert.equal(codeOf(saveProduct({ name: "Cera" })), "missing_price");
assert.equal(codeOf(saveProduct({ price: 100, priceIncludesIva: false })), "missing_name");
assert.equal(codeOf(saveProduct({ name: "lavandina", presentation: "5 l", price: 90, priceIncludesIva: false })), "duplicated");
assert.equal(codeOf(saveProduct({ name: "Cera", price: 0.001, priceIncludesIva: false })), "invalid_values");
assert.equal(codeOf(saveProduct({ name: "Cera", price: 10, priceIncludesIva: false, supplierUrl: "prolimpio" })), "invalid_values");

// --- A change keeps what was not asked for; "" clears a field.
const cheaper = saveProduct({ productId: "p1", price: 120, priceIncludesIva: false }, at);
assert.ok(cheaper.ok);
assert.deepEqual(cheaper.payload.values, {
  name: "Lavandina", presentation: "5 L", category: "Líquidos", supplier: "Prolimpio", supplierUrl: null, netPrice: 120, ivaPercent: 22,
});
assert.equal(cheaper.payload.baseUpdatedAt, at.toISOString());
assert.equal(changesLine(cheaper.summary), `Precio sin IVA ${formatMoney(100)} → ${formatMoney(120)}`);
const cleared = saveProduct({ productId: "p1", supplier: "" }, at);
assert.ok(cleared.ok && cleared.payload.values.supplier === null && cleared.payload.values.netPrice === 100);
assert.equal(codeOf(saveProduct({ productId: "p1", name: "Lavandina" }, at)), "no_changes");
assert.equal(codeOf(saveProduct({ productId: "p9", name: "Cera" }, at)), "not_found");

// --- Packages: items by id, an archived product only stays where it was.
const savePackage = (input: object) =>
  buildSavePackageProposal({ baseUpdatedAt: at, catalog, input: { packageId: null, name: null, description: null, items: null, ...input } });
const newKit = savePackage({ name: "Casa", items: [{ productId: "p1", quantity: 2 }, { productId: "p2", quantity: 1.5 }] });
assert.ok(newKit.ok);
assert.deepEqual([newKit.summary.catalog?.net, newKit.summary.catalog?.lines.map((line) => line.label)], [275, ["2 × Lavandina 5 L", "1,5 × Jabón 5 L"]]);
const changedKit = savePackage({ packageId: "k1", items: [{ productId: "p1", quantity: 3 }, { productId: "p9", quantity: 1 }] });
assert.ok(changedKit.ok);
assert.deepEqual(changedKit.summary.changes.map((item) => item.field), ["product_items"]);
assert.match(String(changedKit.summary.changes[0].before), /^2 × Lavandina/);
assert.match(String(changedKit.summary.changes[0].after), /^3 × Lavandina.*\n1 línea igual$/);
assert.equal(changesLine(changedKit.summary), null);
const renamed = savePackage({ packageId: "k1", name: "Oficina mediana" });
assert.ok(renamed.ok && renamed.payload.values.items.length === 2);
assert.equal(codeOf(savePackage({ packageId: "k1", name: "Oficina chica" })), "no_changes");
assert.equal(codeOf(savePackage({ name: "OFICINA CHICA", items: [{ productId: "p1", quantity: 1 }] })), "duplicated");
assert.equal(codeOf(savePackage({ name: "Casa", items: [{ productId: "p9", quantity: 1 }] })), "not_found");
assert.equal(codeOf(savePackage({ name: "Casa", items: [{ productId: "p1", quantity: 1 }, { productId: "p1", quantity: 2 }] })), "invalid_values");
assert.equal(codeOf(savePackage({ name: "Casa", items: [] })), "missing_items");
assert.equal(codeOf(savePackage({ packageId: "k9", name: "Casa" })), "not_found");

// --- What is saved is what is confirmed, and what the card and the prompt say.
[created, cheaper, newKit, changedKit].forEach((built) => {
  const parsed = parseProposalPayload(built.kind, roundTrip(built.payload));
  assert.deepEqual(parsed?.payload, built.payload);
  assert.ok(parsed && isCatalogProposal(parsed));
});
assert.equal(parseProposalPayload("SAVE_PRODUCT", { ...created.payload, values: { ...created.payload.values, netPrice: 0 } }), null);
assert.deepEqual(
  [proposalEyebrow("SAVE_PRODUCT", created.summary), proposalEyebrow("SAVE_PACKAGE", changedKit.summary)],
  ["Crear producto", "Cambiar paquete"]
);
assert.deepEqual([confirmLabel("SAVE_PRODUCT", null), confirmLabel("SAVE_PACKAGE", null)], ["Guardar producto", "Guardar paquete"]);
assert.equal(proposalFigure("SAVE_PACKAGE", newKit.summary, null), `${formatMoney(275)} + IVA`);
assert.deepEqual(receiptText("SAVE_PRODUCT", "CONFIRMED", created.summary, null), {
  title: "Producto guardado", detail: `Limpiavidrios 500 ml · ${formatMoney(100)} + IVA`,
});
assert.match(
  formatProposalsForPrompt([{ kind: "SAVE_PRODUCT", status: "EXECUTING", summary: cheaper.summary, result: null, error: null, unknownOutcome: true }]),
  /Cambiar el producto “Lavandina 5 L” \(Precio sin IVA 100 → 120\).*revisá el catálogo con searchProducts/
);
