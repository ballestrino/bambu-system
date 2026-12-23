"use client";

import { useQuery } from "@tanstack/react-query";

import { readProductCatalog } from "@/components/products/actions/product-reads";
import type { ProductCatalog } from "@/lib/products/types";

export const productCatalogQueryKey = ["products", "catalog"] as const;

// El catálogo para la página de Productos y para elegir productos en un
// presupuesto. Las mutaciones invalidan productCatalogQueryKey.
export const useProductCatalog = (initialData?: ProductCatalog) =>
  useQuery({
    queryKey: productCatalogQueryKey,
    queryFn: async () => {
      const result = await readProductCatalog();
      if ("error" in result) throw new Error(result.error);
      return result;
    },
    initialData,
    staleTime: 60_000,
  });
