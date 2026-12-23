import { productLineTotal } from "@/lib/budget-lines";
import type { ProductDto, ProductPackageDto } from "@/lib/products/types";
import { MAX_PRODUCT_LINES, type BudgetProductItem } from "@/schemas/budget-lines";

// Del catálogo a las líneas de un presupuesto. Cada línea es una copia: editarla
// no toca el catálogo y un cambio del catálogo no la mueve. Puro.

const cents = (value: number) => Math.round(value * 100) / 100;

// Los límites de BudgetProductItemSchema: un nombre más largo no dejaría guardar.
const clip = (value: string | null, max: number) => value?.trim().slice(0, max).trim() || null;

export const productToLine = (
  product: ProductDto,
  quantity = 1,
  packageName: string | null = null
): BudgetProductItem => ({
  product_id: product.id,
  package_name: clip(packageName, 80),
  name: clip(product.name, 120) ?? "Producto",
  presentation: clip(product.presentation, 80),
  quantity,
  unit_price: cents(product.netPrice),
});

export const packageToLines = (productPackage: ProductPackageDto) =>
  productPackage.items.map((item) => productToLine(item.product, item.quantity, productPackage.name));

export const emptyProductLine = (): BudgetProductItem => ({
  product_id: null,
  package_name: null,
  name: "",
  presentation: null,
  quantity: 1,
  unit_price: 0,
});

const sameProduct = (a: BudgetProductItem, b: BudgetProductItem) =>
  a.product_id !== null && a.product_id === b.product_id && (a.package_name || null) === (b.package_name || null);

// Un producto que ya está en el mismo grupo suma su cantidad y conserva el
// precio de la línea. null: se pasaría del máximo de líneas.
export const addProductLines = (current: BudgetProductItem[], added: BudgetProductItem[]) => {
  const items = [...current];
  added.forEach((line) => {
    const index = items.findIndex((item) => sameProduct(item, line));
    if (index < 0) items.push(line);
    else {
      const quantity = (Number(items[index].quantity) || 0) + line.quantity;
      items[index] = { ...items[index], quantity: Math.round(quantity * 1000) / 1000 };
    }
  });
  return items.length > MAX_PRODUCT_LINES ? null : items;
};

export const updateProductLine = (items: BudgetProductItem[], index: number, patch: Partial<BudgetProductItem>) =>
  items.map((item, position) => (position === index ? { ...item, ...patch } : item));

export const removeProductLine = (items: BudgetProductItem[], index: number) =>
  items.filter((_, position) => position !== index);

export const removePackageLines = (items: BudgetProductItem[], packageName: string) =>
  items.filter((item) => item.package_name !== packageName);

export type ProductLineGroup = {
  // index: el lugar de la línea en product_items, que es donde se edita.
  lines: { index: number; item: BudgetProductItem }[];
  packageName: string | null;
  total: number;
};

// Los paquetes en el orden en que entraron y, al final, los productos sueltos.
export const groupProductLines = (items: BudgetProductItem[]): ProductLineGroup[] => {
  const groups = new Map<string | null, ProductLineGroup["lines"]>();
  items.forEach((item, index) => {
    const key = item.package_name || null;
    groups.set(key, [...(groups.get(key) ?? []), { index, item }]);
  });
  return [...groups]
    .sort(([a], [b]) => Number(a === null) - Number(b === null))
    .map(([packageName, lines]) => ({
      lines,
      packageName,
      total: cents(lines.reduce((total, line) => total + productLineTotal(line.item), 0)),
    }));
};

// El precio de hoy en el catálogo si no es el de la línea. null: es el mismo, la
// línea se escribió a mano o el producto ya no está en el catálogo.
export const catalogPriceChange = (item: BudgetProductItem, products: ProductDto[] | undefined) => {
  const product = item.product_id ? products?.find((candidate) => candidate.id === item.product_id) : undefined;
  if (!product) return null;
  const price = cents(product.netPrice);
  return price === cents(Number(item.unit_price) || 0) ? null : price;
};
