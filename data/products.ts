import "server-only";

import type { Product } from "@prisma/client";

import { getBudgetAdminSession } from "@/lib/budget-admin";
import { db } from "@/lib/db";
import type { ProductCatalog, ProductDto } from "@/lib/products/types";

export const toProductDto = (product: Product): ProductDto => ({
  id: product.id,
  name: product.name,
  presentation: product.presentation,
  category: product.category,
  supplier: product.supplier,
  supplierUrl: product.supplierUrl,
  netPrice: Number(product.netPrice),
  ivaPercent: Number(product.ivaPercent),
  priceCheckedAt: product.priceCheckedAt?.toISOString() ?? null,
  isDefault: product.defaultKey !== null,
});

// Los productos sin archivar y todos los paquetes. Un paquete muestra igual un
// producto que después se archivó.
export const getProductCatalog = async (): Promise<ProductCatalog | { error: string }> => {
  const admin = await getBudgetAdminSession();
  if ("error" in admin) return { error: admin.error };

  const [products, packages] = await Promise.all([
    db.product.findMany({ where: { archivedAt: null }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
    db.productPackage.findMany({
      orderBy: { name: "asc" },
      include: { items: { orderBy: { position: "asc" }, include: { product: true } } },
    }),
  ]);

  return {
    products: products.map(toProductDto),
    packages: packages.map((item) => {
      const items = item.items.map((line) => ({ quantity: Number(line.quantity), product: toProductDto(line.product) }));
      const netTotal = items.reduce((total, line) => total + line.quantity * line.product.netPrice, 0);
      return { id: item.id, name: item.name, description: item.description, items, netTotal: Math.round(netTotal * 100) / 100 };
    }),
  };
};
