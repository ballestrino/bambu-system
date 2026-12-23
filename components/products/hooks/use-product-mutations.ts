"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  archiveProductAction,
  deletePackageAction,
  savePackageAction,
  saveProductAction,
} from "@/components/products/actions/product-mutations.action";
import { productCatalogQueryKey } from "@/components/products/hooks/use-product-catalog";
import ValidationError from "@/instances/validation-error";

// El mensaje de la acción; un corte de red trae uno en inglés que no ayuda.
export const mutationMessage = (error: unknown) =>
  error instanceof ValidationError ? error.message : "No se pudo guardar. Revisá la conexión y probá de nuevo";

// Devolver la invalidación deja la mutación pendiente hasta que la lista está
// al día: el diálogo se cierra con el cambio ya a la vista.
export const useProductMutations = () => {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: productCatalogQueryKey });

  return {
    saveProduct: useMutation({ mutationFn: saveProductAction, onSuccess }),
    archiveProduct: useMutation({ mutationFn: archiveProductAction, onSuccess }),
    savePackage: useMutation({ mutationFn: savePackageAction, onSuccess }),
    deletePackage: useMutation({ mutationFn: deletePackageAction, onSuccess }),
  };
};
