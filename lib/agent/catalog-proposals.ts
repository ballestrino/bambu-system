import { productLineName } from "@/lib/agent/budget-line-texts";
import { describeLineChange } from "@/lib/agent/budget-line-diff";
import type { ProposalChange, ProposalSummary, ProposalValue } from "@/lib/agent/proposals";
import { grossFromNet, netFromGross, packageTotals, roundMoney } from "@/lib/products/product-price";
import type { ProductCatalog, ProductDto, ProductPackageItemDto } from "@/lib/products/types";
import type { ProposeSavePackageInput, ProposeSaveProductInput } from "@/schemas/agent-products";
import { PackageFieldsSchema, ProductFieldsSchema } from "@/schemas/products";

// Las propuestas del agente sobre el catálogo: crear o cambiar un producto o
// un paquete. Puro: el catálogo llega leído y nada se guarda acá.
export const PRODUCTS_URL = "/dashboard/products";
export const PRODUCT_STALE_MESSAGE = "El producto cambió desde la propuesta: pedile al asistente una nueva.";
export const PACKAGE_STALE_MESSAGE = "El paquete cambió desde la propuesta: pedile al asistente una nueva.";

export type CatalogSummary = {
  type: "product" | "package";
  isNew: boolean;
  // El precio que queda, en pesos: del producto o la suma del paquete.
  net: number;
  gross: number;
  // Los datos de un producto nuevo.
  facts: { label: string; value: string }[];
  // Los productos con los que queda el paquete.
  lines: { label: string; amount: number }[];
};

const refuse = (code: string, message: string) => ({ ok: false as const, code, message });

const summaryOf = (title: string, name: string, changes: ProposalChange[], catalog: CatalogSummary): ProposalSummary => ({
  title, name, slug: null, changes, inputs: null, before: null, after: null, stored: [], warnings: [], catalog,
});

const sameText = (a: string | null, b: string | null) => (a ?? "").toLowerCase() === (b ?? "").toLowerCase();

const PRODUCT_LABELS = {
  name: "Nombre",
  presentation: "Presentación",
  category: "Categoría",
  supplier: "Proveedor",
  supplierUrl: "Link",
  netPrice: "Precio sin IVA",
  ivaPercent: "IVA",
} as const;

const PRODUCT_FIELDS = Object.keys(PRODUCT_LABELS) as (keyof typeof PRODUCT_LABELS)[];
const FACTS = ["presentation", "category", "supplier"] as const;

export const buildSaveProductProposal = ({
  baseUpdatedAt,
  input,
  products,
}: {
  baseUpdatedAt: Date | null;
  input: ProposeSaveProductInput;
  products: ProductDto[];
}) => {
  const current = input.productId ? products.find((product) => product.id === input.productId) : null;
  if (current === undefined) return refuse("not_found", "No encontré ese producto en el catálogo: buscalo con searchProducts.");
  if (!current && !input.name) return refuse("missing_name", "Falta el nombre del producto: preguntáselo al usuario.");
  if (!current && input.price === null) return refuse("missing_price", "Falta el precio del producto: preguntáselo al usuario.");
  if (input.price !== null && input.priceIncludesIva === null) {
    return refuse("missing_iva", "Falta saber si ese precio es con IVA o sin IVA: preguntáselo al usuario.");
  }

  const ivaPercent = input.ivaPercent ?? current?.ivaPercent ?? 22;
  const netPrice =
    input.price === null ? current!.netPrice : input.priceIncludesIva ? netFromGross(input.price, ivaPercent) : input.price;
  const parsed = ProductFieldsSchema.safeParse({
    name: input.name || current?.name,
    presentation: input.presentation ?? current?.presentation,
    category: input.category ?? current?.category,
    supplier: input.supplier ?? current?.supplier,
    supplierUrl: input.supplierUrl ?? current?.supplierUrl,
    netPrice,
    ivaPercent,
  });
  if (!parsed.success) return refuse("invalid_values", `${parsed.error.issues[0]?.message ?? "Datos inválidos"}.`);
  const values = parsed.data;

  const twin = products.find(
    (product) => product.id !== current?.id && sameText(product.name, values.name) && sameText(product.presentation, values.presentation)
  );
  if (twin) {
    return refuse("duplicated", `Ya hay un producto con ese nombre y esa presentación (product_id ${twin.id}): cambiá ese o usá otro nombre.`);
  }

  const changes = current
    ? PRODUCT_FIELDS.filter((field) => current[field] !== values[field]).map((field): ProposalChange => ({
        field,
        label: PRODUCT_LABELS[field],
        before: current[field] as ProposalValue,
        after: values[field] as ProposalValue,
      }))
    : [];
  if (current && !changes.length) return refuse("no_changes", "Ese producto ya tiene esos datos.");

  const name = productLineName(current ?? values);
  return {
    ok: true as const,
    kind: "SAVE_PRODUCT" as const,
    payload: { productId: current?.id ?? null, baseUpdatedAt: baseUpdatedAt?.toISOString() ?? null, values },
    summary: summaryOf(current ? `Cambiar el producto “${name}”` : `Crear el producto “${name}”`, name, changes, {
      type: "product",
      isNew: !current,
      net: values.netPrice,
      gross: grossFromNet(values.netPrice, values.ivaPercent),
      facts: current ? [] : FACTS.flatMap((field) => (values[field] ? [{ label: PRODUCT_LABELS[field], value: values[field] }] : [])),
      lines: [],
    }),
  };
};

const toBudgetItems = (items: ProductPackageItemDto[]) =>
  items.map(({ product, quantity }) => ({
    product_id: product.id,
    package_name: null,
    name: product.name,
    presentation: product.presentation,
    quantity,
    unit_price: product.netPrice,
  }));

export const buildSavePackageProposal = ({
  baseUpdatedAt,
  catalog,
  input,
}: {
  baseUpdatedAt: Date | null;
  catalog: Pick<ProductCatalog, "packages" | "products">;
  input: ProposeSavePackageInput;
}) => {
  const current = input.packageId ? catalog.packages.find((item) => item.id === input.packageId) : null;
  if (current === undefined) return refuse("not_found", "No encontré ese paquete: buscalo con searchProducts.");
  if (!current && !input.name) return refuse("missing_name", "Falta el nombre del paquete: preguntáselo al usuario.");
  if (!current && !input.items?.length) return refuse("missing_items", "Falta qué productos lleva el paquete y cuántos de cada uno.");

  const wanted = input.items ?? current!.items.map(({ product, quantity }) => ({ productId: product.id, quantity }));
  const parsed = PackageFieldsSchema.safeParse({
    name: input.name || current?.name,
    description: input.description ?? current?.description,
    items: wanted,
  });
  if (!parsed.success) return refuse("invalid_values", `${parsed.error.issues[0]?.message ?? "Datos inválidos"}.`);
  const values = parsed.data;
  if (catalog.packages.some((item) => item.id !== current?.id && sameText(item.name, values.name))) {
    return refuse("duplicated", "Ya hay un paquete con ese nombre: cambiá ese o usá otro nombre.");
  }

  // Un producto archivado sigue en el paquete que ya lo tenía.
  const available = [...catalog.products, ...(current?.items.map(({ product }) => product) ?? [])];
  const items = values.items.map(({ productId, quantity }) => ({ quantity, product: available.find(({ id }) => id === productId) }));
  const missing = values.items.find((_, index) => !items[index].product);
  if (missing) return refuse("not_found", `No encontré el producto ${missing.productId} en el catálogo: buscalo con searchProducts.`);
  const resolved = items as ProductPackageItemDto[];

  const text = (field: "name" | "description", label: string): ProposalChange[] =>
    current && current[field] !== values[field] ? [{ field, label, before: current[field], after: values[field] }] : [];
  const lines = current
    ? describeLineChange("product_items", { product_items: toBudgetItems(current.items) }, { product_items: toBudgetItems(resolved) })
    : null;
  const changes = [...text("name", "Nombre"), ...text("description", "Descripción"), ...(lines ? [lines] : [])];
  if (current && !changes.length) return refuse("no_changes", "Ese paquete ya tiene esos datos.");

  const name = current?.name ?? values.name;
  return {
    ok: true as const,
    kind: "SAVE_PACKAGE" as const,
    payload: { packageId: current?.id ?? null, baseUpdatedAt: baseUpdatedAt?.toISOString() ?? null, values },
    summary: summaryOf(current ? `Cambiar el paquete “${name}”` : `Crear el paquete “${name}”`, name, changes, {
      type: "package",
      isNew: !current,
      ...packageTotals(resolved),
      facts: [],
      lines: resolved.map(({ product, quantity }) => ({
        label: `${quantity.toLocaleString("es-UY")} × ${productLineName(product)}`,
        amount: roundMoney(quantity * product.netPrice),
      })),
    }),
  };
};
