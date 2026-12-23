import { Suspense } from "react";

import { ProductsLoading } from "@/components/products/products-loading";
import { ProductsPage } from "@/components/products/products-page";

export const metadata = { title: "Productos" };

// Catálogo de productos y paquetes para los presupuestos (docs/budget-lines.md).
export default function ProductsRoute() {
  return (
    <Suspense fallback={<ProductsLoading />}>
      <ProductsPage />
    </Suspense>
  );
}
