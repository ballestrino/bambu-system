import { productLineName } from "@/lib/agent/budget-line-texts";
import { roundMoney } from "@/lib/agent/tool-result";
import type { ProductCatalog, ProductDto } from "@/lib/products/types";
import { normalizeSearchText } from "@/lib/search-text";

// La búsqueda del agente en el catálogo de productos y sus paquetes. Cada fila
// usa los nombres de product_items: el modelo las copia tal cual a changes.
// Puro: la lectura, con el guard admin, está en data/products.ts.
export const PRODUCT_SEARCH_LIMIT = 15;
export const PACKAGE_SEARCH_LIMIT = 5;

// Todas las palabras, en cualquier campo: "lavandina 5 l" encuentra
// "Lavandina" en presentación "5 L".
const matcher = (query: string | null) => {
  const words = normalizeSearchText(query ?? "").split(/\s+/).filter(Boolean);
  return (fields: (string | null)[]) => {
    const text = normalizeSearchText(fields.filter(Boolean).join(" "));
    return words.every((word) => text.includes(word));
  };
};

const toLine = (product: ProductDto) => ({
  product_id: product.id,
  name: product.name,
  presentation: product.presentation,
  unit_price: roundMoney(product.netPrice),
});

export const searchCatalog = (catalog: ProductCatalog, query: string | null) => {
  const matches = matcher(query);
  const products = catalog.products.filter((item) =>
    matches([item.name, item.presentation, item.category, item.supplier])
  );
  // Un paquete aparece por su nombre o por un producto que lleva.
  const packages = catalog.packages.filter(
    (item) =>
      matches([item.name, item.description]) ||
      item.items.some(({ product }) => matches([product.name, product.presentation]))
  );
  const rows = [
    ...packages.slice(0, PACKAGE_SEARCH_LIMIT).map((item) => ({
      type: "package" as const,
      package_id: item.id,
      package_name: item.name,
      total: roundMoney(item.netTotal),
      items: item.items.map(({ quantity, product }) => ({ ...toLine(product), quantity })),
    })),
    ...products.slice(0, PRODUCT_SEARCH_LIMIT).map((item) => ({ type: "product" as const, ...toLine(item) })),
  ];
  return {
    total: packages.length + products.length,
    truncated: rows.length < packages.length + products.length,
    rows,
    grounding: {
      amounts: rows.flatMap((row) =>
        row.type === "package" ? [row.total, ...row.items.map((item) => item.unit_price)] : [row.unit_price]
      ),
    },
  };
};

export type ProductSearchRow = ReturnType<typeof searchCatalog>["rows"][number];

// "2 × Lavandina 5 L, 1 × Guantes", para la tarjeta de un paquete.
export const packageItemsText = (items: { name: string; presentation: string | null; quantity: number }[]) =>
  items.map((item) => `${item.quantity.toLocaleString("es-UY")} × ${productLineName(item)}`).join(", ");
