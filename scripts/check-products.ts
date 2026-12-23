// Catálogo de productos (85): conversión de IVA, schemas y productos por defecto.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseMoneyInput } from "../components/billing/billing-format";
import { toPriceInputText } from "../components/products/product-format";
import { filterProducts, listCategories } from "../components/products/product-list-model";
import { grossFromNet, netFromGross, packageTotals, parseQuantity } from "../lib/products/product-price";
import type { ProductDto } from "../lib/products/types";
import { PackageFieldsSchema, ProductFieldsSchema, ProductIdSchema } from "../schemas/products";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");

// 1. IVA: un precio entero con IVA vuelve igual, y el sin IVA nunca se mueve.
assert.equal(netFromGross(229, 22), 187.7);
for (const iva of [22, 10, 0]) {
  for (let price = 1; price <= 3000; price += 1) {
    assert.equal(grossFromNet(netFromGross(price, iva), iva), price, `${price} con IVA ${iva}`);
    const net = price + 0.37;
    assert.equal(netFromGross(grossFromNet(net, iva), iva), net, `${net} sin IVA ${iva}`);
  }
}
assert.equal(grossFromNet(100, 22), 122);
assert.equal(grossFromNet(100.01, 22), 122.01);
// Abrir y guardar sin tocar nada deja el mismo precio.
[187.7, 1234.56, 0.5, 12000].forEach((net) => assert.equal(parseMoneyInput(toPriceInputText(net)), net));

// 2. Cantidades: el punto es decimal.
([["2", 2], ["0,5", 0.5], ["0.500", 0.5], ["1.250", 1.25], [" 3 ", 3], [",5", 0.5]] as const).forEach(([text, value]) =>
  assert.equal(parseQuantity(text), value, text)
);
["", "a", "-1", "1,2345", "1.000,5"].forEach((text) => assert.equal(parseQuantity(text), null, text));

// 3. Schemas.
const product = { name: "  Balde ", presentation: "", category: null, supplier: "", supplierUrl: "", netPrice: 90.984, ivaPercent: 22 };
assert.deepEqual(ProductFieldsSchema.parse(product), {
  name: "Balde", presentation: null, category: null, supplier: null, supplierUrl: null, netPrice: 90.98, ivaPercent: 22,
});
for (const bad of [
  { name: " " }, { netPrice: 0 }, { netPrice: -1 }, { netPrice: Number.NaN }, { netPrice: 0.001 }, { ivaPercent: 21 },
  { supplierUrl: "javascript:alert(1)" }, { supplierUrl: "prolimpio.com.uy" }, { name: "x".repeat(121) },
]) {
  assert.equal(ProductFieldsSchema.safeParse({ ...product, ...bad }).success, false, JSON.stringify(bad));
}
const pack = { name: "Oficina chica", description: "", items: [{ productId: "a", quantity: 0.5 }, { productId: "b", quantity: 2 }] };
assert.equal(PackageFieldsSchema.parse(pack).description, null);
for (const items of [[], [{ productId: "a", quantity: 0 }], [pack.items[0], pack.items[0]], [{ productId: "", quantity: 1 }]]) {
  assert.equal(PackageFieldsSchema.safeParse({ ...pack, items }).success, false, JSON.stringify(items));
}

// 4. Productos por defecto: los precios de la tienda, leídos el 2026-12-23.
const SHOP_PRICES = [
  229, 276, 535, 996, 609, 303, 485, 496, 166, 149, 870, 165, 188, 338, 638, 788, 91, 280, 203, 171, 124, 92, 91, 154, 103, 196,
  172, 302, 159, 129, 359, 276, 111, 98,
];
const sql = read("prisma/migrations/20261223130000_default_products/migration.sql");
const rows = [...sql.matchAll(/^ {2}\('([^']+)', '([^']+)', (?:'([^']+)'|NULL), '([^']+)', '([^']+)', (\d+\.\d{2}), '([^']+)'\),?$/gm)];
assert.equal(rows.length, SHOP_PRICES.length, "cantidad de productos");
assert.equal(sql.match(/^ {2}\(/gm)?.length, rows.length, "hay filas que no se leen");
const unique = (values: string[], label: string) => assert.equal(new Set(values).size, values.length, `${label} repetido`);
unique(rows.map((row) => row[7]), "defaultKey");
unique(rows.map((row) => `${row[2]}|${row[3]}`), "nombre y presentación");
unique(rows.map((row) => row[5]), "link");
const seeded: ProductDto[] = rows.map((row, index) => {
  const [, id, name, presentation, category, supplierUrl, price, key] = row;
  const netPrice = Number(price);
  assert.equal(id, key);
  assert.ok(ProductIdSchema.safeParse(id).success, `id ${id}`);
  assert.ok(supplierUrl.startsWith("https://www.prolimpio.com.uy/producto/"), supplierUrl);
  assert.equal(netPrice, netFromGross(SHOP_PRICES[index], 22), name);
  assert.equal(grossFromNet(netPrice, 22), SHOP_PRICES[index], name);
  const fields = { name, presentation: presentation ?? null, category, supplier: "Prolimpio", supplierUrl, netPrice, ivaPercent: 22 };
  assert.ok(ProductFieldsSchema.safeParse(fields).success, name);
  return { ...fields, id, isDefault: true, priceCheckedAt: null };
});
assert.match(sql, /ON CONFLICT \("defaultKey"\) DO NOTHING;/);
assert.doesNotMatch(sql, /\b(UPDATE|DELETE|DROP|ALTER|TRUNCATE)\b/);

// 5. Lista y totales.
assert.equal(filterProducts(seeded, { category: "all", query: "limpiabanos" }).length, 2);
assert.equal(filterProducts(seeded, { category: "Bolsas", query: "" }).length, 3);
assert.equal(listCategories(seeded).reduce((total, { count }) => total + count, 0), seeded.length);
assert.deepEqual(packageTotals([{ product: seeded[0], quantity: 2 }, { product: seeded[1], quantity: 0.5 }]), { net: 488.52, gross: 596 });

// 6. Cada acción pide la sesión de admin antes de tocar la base.
for (const path of ["actions/products/products.ts", "actions/products/packages.ts"]) {
  const text = read(path);
  assert.match(text, /^"use server";\n/, path);
  for (const body of text.split(/^export const /m).slice(1)) {
    assert.match(body, /^\w+ = async \([^)]*\) => \{\n {2}const admin = await getBudgetAdminSession\(\);\n {2}if \("error" in admin\) return/, path);
    assert.match(body, /Schema\.safeParse\(/, path);
  }
}

console.log(`products checks passed (${rows.length} productos por defecto)`);
