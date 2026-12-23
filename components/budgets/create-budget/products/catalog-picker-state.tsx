"use client";

import Link from "next/link";
import type { UseQueryResult } from "@tanstack/react-query";
import { ExternalLink, LoaderCircle, RotateCw } from "lucide-react";

import { creatorOutlineButtonClass } from "@/components/budgets/create-budget/creator-ui";
import type { ProductCatalog } from "@/lib/products/types";
import { cn } from "@/lib/utils";

type CatalogPickerStateProps = { catalog: UseQueryResult<ProductCatalog>; emptyMessage: string };

// El catálogo cargando, con error o vacío, dentro del selector.
export const CatalogPickerState = ({ catalog, emptyMessage }: CatalogPickerStateProps) => {
  if (!catalog.data && catalog.isFetching) {
    return (
      <p className="flex items-center gap-2 p-4 text-sm text-ops-text-muted" role="status">
        <LoaderCircle className="size-4 animate-spin" />
        Cargando el catálogo…
      </p>
    );
  }
  const failed = !catalog.data;

  return (
    <div className="flex flex-col gap-3 p-4">
      <p className="text-sm text-ops-text" role={failed ? "alert" : "status"}>
        {failed ? "No se pudo cargar el catálogo. Lo que ya está en la lista no se perdió." : emptyMessage}
      </p>
      <div className="flex flex-wrap gap-2">
        {failed ? null : (
          // En otra pestaña: salir de acá perdería lo que falta guardar.
          <Link className={creatorOutlineButtonClass} href="/dashboard/products" target="_blank">
            <ExternalLink className="size-4" />
            Ir a Productos
          </Link>
        )}
        <button className={creatorOutlineButtonClass} disabled={catalog.isFetching} onClick={() => void catalog.refetch()} type="button">
          <RotateCw className={cn("size-4", catalog.isFetching && "animate-spin")} />
          {failed ? "Reintentar" : "Volver a mirar"}
        </button>
      </div>
    </div>
  );
};
