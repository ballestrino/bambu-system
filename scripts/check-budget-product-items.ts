// Productos de un presupuesto (86): del catálogo a las líneas, los paquetes, los
// precios que cambiaron y las dos formas de decir el costo.
import assert from "node:assert/strict";

import {
  chooseProductsWay,
  productsChoiceValues,
  readProductsChoice,
  type ProductsChoice,
} from "../components/budgets/create-budget/products/products-choice";
import { listBudgetChanges } from "../components/budgets/edit-budget/budget-edit-changes";
import {
  addProductLines,
  catalogPriceChange,
  emptyProductLine,
  groupProductLines,
  packageToLines,
  productToLine,
  removePackageLines,
  removeProductLine,
  updateProductLine,
} from "../lib/products/budget-items";
import type { ProductDto, ProductPackageDto } from "../lib/products/types";
import { BudgetProductItemSchema, MAX_PRODUCT_LINES } from "../schemas/budget-lines";
import { defaultBudgetValues } from "../schemas/BudgetSchema";

const product = (id: string, name: string, netPrice: number, presentation: string | null = null): ProductDto => ({
  id, name, presentation, netPrice, category: null, supplier: null, supplierUrl: null, ivaPercent: 22, priceCheckedAt: null, isDefault: true,
});
const bleach = product("p1", "Lavandina", 154.92, "5 L");
const gloves = product("p2", "Guantes", 140.98);
const office: ProductPackageDto = {
  id: "k1", name: "Oficina chica", description: null, netTotal: 380.33,
  items: [{ quantity: 2, product: bleach }, { quantity: 0.5, product: gloves }],
};

// 1. Producto y paquete a líneas: copia sin IVA, con cantidades, y se puede guardar.
const lines = packageToLines(office);
assert.deepEqual(lines[0], {
  product_id: "p1", package_name: "Oficina chica", name: "Lavandina", presentation: "5 L", quantity: 2, unit_price: 154.92,
});
assert.equal(lines[1].quantity, 0.5);
// El mismo orden de claves que lo guardado: la edición compara el JSON.
[...lines, productToLine(gloves)].forEach((line) =>
  assert.equal(JSON.stringify(BudgetProductItemSchema.parse(line)), JSON.stringify(line))
);
const long = productToLine(product("p3", "x".repeat(200), 1, "y".repeat(200)), 1, "z".repeat(200));
assert.ok(BudgetProductItemSchema.safeParse(long).success, "nombres largos");
assert.equal(BudgetProductItemSchema.safeParse(emptyProductLine()).success, false, "a mano pide el nombre");

// 2. Agregar: lo repetido suma en su grupo y conserva el precio de la línea.
const loose = productToLine(bleach);
const mixed = addProductLines([loose, emptyProductLine()], lines);
assert.equal(mixed?.length, 4);
const edited = updateProductLine(lines, 0, { unit_price: 100 });
const twice = addProductLines(edited, lines);
assert.deepEqual(twice?.map((line) => [line.quantity, line.unit_price]), [[4, 100], [1, 140.98]]);
assert.equal(lines[0].quantity, 2, "no cambia lo que recibe");
assert.equal(bleach.netPrice, 154.92, "no toca el catálogo");
assert.equal(addProductLines([emptyProductLine()], [emptyProductLine()])?.length, 2, "a mano no se juntan");
const full = Array.from({ length: MAX_PRODUCT_LINES }, emptyProductLine);
assert.equal(addProductLines(full, [loose]), null);

// 3. Agrupar conserva el índice; los sueltos van al final.
const groups = groupProductLines(mixed ?? []);
assert.deepEqual(groups.map((group) => [group.packageName, group.lines.map((line) => line.index), group.total]), [
  ["Oficina chica", [2, 3], 380.33],
  [null, [0, 1], 154.92],
]);
assert.deepEqual(removePackageLines(mixed ?? [], "Oficina chica"), [loose, emptyProductLine()]);
assert.deepEqual(removeProductLine(lines, 0), [lines[1]]);
assert.deepEqual(groupProductLines([]), []);

// 4. El precio que cambió en el catálogo se avisa; nunca se aplica solo.
const dearer = [{ ...bleach, netPrice: 160 }, gloves];
assert.equal(catalogPriceChange(lines[0], dearer), 160);
assert.equal(catalogPriceChange(lines[1], dearer), null);
assert.equal(catalogPriceChange(emptyProductLine(), dearer), null);
assert.equal(catalogPriceChange(lines[0], [gloves]), null, "archivado");
assert.equal(catalogPriceChange(lines[0], undefined), null, "sin catálogo");
assert.equal(catalogPriceChange(updateProductLine(lines, 0, { unit_price: 160 })[0], dearer), null);

// 5. Abrir un presupuesto guardado no lo cambia, con monto o con lista.
const saved = (product_items: typeof lines | null, products_price: number) => ({ ...defaultBudgetValues, product_items, products_price });
[saved(null, 1234.56), saved(lines, 380.33), saved(null, 0)].forEach((values) => {
  const written = productsChoiceValues(readProductsChoice(values));
  assert.deepEqual(written, { product_items: values.product_items, products_price: values.products_price });
  assert.deepEqual(listBudgetChanges(values, { ...values, ...written }, "a", "a"), []);
});

// 6. Cambiar de forma y apagar no pierde nada; apagado es $ 0 y sin lista.
const step = (choice: ProductsChoice) => readProductsChoice(productsChoiceValues(choice), choice);
const amount = readProductsChoice(saved(null, 500));
const emptyList = step(chooseProductsWay(amount, "list"));
assert.deepEqual([emptyList.on, emptyList.way, emptyList.items], [true, "list", []]);
assert.deepEqual(productsChoiceValues(emptyList), { product_items: null, products_price: 0 });
assert.equal(step(chooseProductsWay(emptyList, "amount")).amount, 500);
const withList = step({ ...emptyList, items: lines });
assert.equal(productsChoiceValues(withList).products_price, 380.33);
const off = step({ ...withList, on: false });
assert.equal(off.on, false);
assert.deepEqual(productsChoiceValues(off), { product_items: null, products_price: 0 });
assert.deepEqual(step({ ...off, on: true }), withList);
const back = step(chooseProductsWay(withList, "amount"));
assert.deepEqual([back.amount, step(chooseProductsWay(back, "list")).items], [500, lines]);
assert.equal(chooseProductsWay(readProductsChoice(saved(lines, 380.33)), "amount").amount, 380.33, "arranca con el total");
// Quitar la última línea deja la lista abierta y vacía.
assert.deepEqual([step({ ...withList, items: [] }).on, step({ ...withList, items: [] }).items], [true, []]);

// 7. Deshacer o descartar desde afuera: manda el formulario.
assert.equal(readProductsChoice(saved(null, 0), withList).on, false);
assert.equal(readProductsChoice(saved(null, 0), amount).on, false);
assert.equal(readProductsChoice(saved(null, 700), withList).amount, 700);
assert.equal(readProductsChoice(saved(lines, 380.33), amount).way, "list");
// Al guardar, dropEmptyLines deja [] si solo había filas en blanco.
assert.deepEqual(readProductsChoice(saved([], 0), { ...withList, items: [emptyProductLine()] }).items, []);

console.log("budget product items checks passed");
