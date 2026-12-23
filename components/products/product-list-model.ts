import { createSearchMatcher } from "@/lib/search-text";
import type { ProductDto, ProductPackageDto } from "@/lib/products/types";

export const ALL_CATEGORIES = "all";
export const NO_CATEGORY = "none";

export type ProductFilters = { archived: boolean; category: string; query: string };

export const emptyProductFilters: ProductFilters = { archived: false, category: ALL_CATEGORIES, query: "" };

export const filterProducts = (products: ProductDto[], { category, query }: Pick<ProductFilters, "category" | "query">) => {
  const matches = createSearchMatcher(query);
  return products.filter(
    (product) =>
      (category === ALL_CATEGORIES || (product.category ?? NO_CATEGORY) === category) &&
      matches([product.name, product.presentation, product.category, product.supplier])
  );
};

// Las categorías son texto libre: salen de los productos que hay.
export const listCategories = (products: ProductDto[]) => {
  const counts = new Map<string, number>();
  products.forEach(({ category }) => counts.set(category ?? NO_CATEGORY, (counts.get(category ?? NO_CATEGORY) ?? 0) + 1));
  return [...counts]
    .map(([value, count]) => ({ count, label: value === NO_CATEGORY ? "Sin categoría" : value, value }))
    .sort((a, b) => Number(a.value === NO_CATEGORY) - Number(b.value === NO_CATEGORY) || a.label.localeCompare(b.label, "es"));
};

export const packagesWith = (packages: ProductPackageDto[], productId: string) =>
  packages.filter((item) => item.items.some((line) => line.product.id === productId));
