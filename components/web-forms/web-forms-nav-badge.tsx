"use client";

import { useWebFormFollowUpSync } from "@/components/web-forms/hooks/use-web-form-follow-ups";
import { useNewWebFormsCount } from "@/components/web-forms/hooks/use-web-forms";
import { cn } from "@/lib/utils";

// Cuántos formularios web nuevos hay, más los seguimientos por responder, al
// lado de "Formularios". Sin nada (o si la lectura falla) no muestra nada.
// También dispara la lectura de respuestas de clientes en contacto@.
export function WebFormsNavBadge({ className }: { className?: string }) {
  useWebFormFollowUpSync();
  const { data } = useNewWebFormsCount();
  if (!data) return null;
  return (
    <span
      className={cn(
        "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ops-bamboo px-1.5 text-[11px] font-semibold tabular-nums text-white",
        className
      )}
      aria-label={data === 1 ? "1 formulario por atender" : `${data} formularios por atender`}
    >
      {data > 99 ? "99+" : data}
    </span>
  );
}
