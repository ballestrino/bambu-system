"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  setWebFormFollowUpAction,
  syncWebFormFollowUpsAction,
} from "@/components/web-forms/actions/web-forms.action";
import { webFormKeys } from "@/components/web-forms/hooks/use-web-forms";

// Seguimiento (feature 76). La clave queda fuera de "web-forms": invalidar los
// formularios después de leer no vuelve a leer el buzón.
const syncKey = ["web-forms-follow-up-sync"] as const;

// Cada 3 minutos con la app a la vista (la barra lateral y la pantalla usan la
// misma query); el servidor además espera 2 minutos entre lecturas.
const SYNC_MS = 3 * 60 * 1000;

export const useWebFormFollowUpSync = () => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: syncKey,
    queryFn: async () => {
      const result = await syncWebFormFollowUpsAction({ force: false });
      if (result.stored > 0) queryClient.invalidateQueries({ queryKey: webFormKeys.all });
      return result;
    },
    refetchInterval: SYNC_MS,
    staleTime: SYNC_MS - 10_000,
    retry: false,
  });
};

// El botón de refrescar: lee el buzón ya y después relee la pantalla.
export const useForceFollowUpSync = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => syncWebFormFollowUpsAction({ force: true }),
    onSuccess: (result) => {
      queryClient.setQueryData(syncKey, result);
      if (result.stored > 0) {
        toast.success(result.stored === 1 ? "Llegó 1 respuesta de un cliente" : `Llegaron ${result.stored} respuestas de clientes`);
      }
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: webFormKeys.all }),
  });
};

export const useSetWebFormFollowUp = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setWebFormFollowUpAction,
    onSuccess: (message: string) => toast.success(message),
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: webFormKeys.all }),
  });
};
