import { TriangleAlert } from "lucide-react";

import { marginWarning, type MarginThresholds, type MarginWarning, type MarginWarningLevel } from "@/lib/budget-margin-level";
import { cn } from "@/lib/utils";

// Colores del aviso de margen bajo, legibles en claro y en oscuro. Siempre van
// con el texto ("Margen bajo"): el color solo no alcanza.
export const MARGIN_LEVEL_BOX: Record<MarginWarningLevel, string> = {
  low: "border-yellow-300 bg-yellow-50 text-yellow-900 dark:border-yellow-700/70 dark:bg-yellow-950/40 dark:text-yellow-100",
  very_low: "border-orange-300 bg-orange-50 text-orange-900 dark:border-orange-700/70 dark:bg-orange-950/40 dark:text-orange-100",
  critical: "border-red-300 bg-red-50 text-red-900 dark:border-red-700/70 dark:bg-red-950/40 dark:text-red-100",
};

// El porcentaje de la lista, pintado del nivel.
export const MARGIN_LEVEL_TEXT: Record<MarginWarningLevel, string> = {
  low: "text-yellow-700 dark:text-yellow-300",
  very_low: "text-orange-700 dark:text-orange-300",
  critical: "text-red-700 dark:text-red-300",
};

export const MARGIN_LEVEL_DOT: Record<MarginWarningLevel, string> = {
  low: "bg-yellow-500",
  very_low: "bg-orange-500",
  critical: "bg-red-600",
};

type BoxProps = {
  className?: string;
  // "sin productos" / "con productos" cuando hay dos opciones.
  option?: string;
  warning: MarginWarning | null;
};

// "Margen bajo · Margen sobre precio 18,4% · por debajo del 20%". Nada sin
// aviso. Solo avisa: no bloquea guardar ni publicar.
export const MarginWarningBox = ({ className, option, warning }: BoxProps) => {
  if (!warning) return null;
  return (
    <div
      className={cn("flex gap-2.5 rounded-xl border p-3 text-[13px]", MARGIN_LEVEL_BOX[warning.level], className)}
      data-margin-level={warning.level}
      role="status"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      <p>
        <strong className="font-semibold">{warning.label}{option ? ` (${option})` : ""}.</strong> {warning.text}.
      </p>
    </div>
  );
};

// Una etiqueta chica (tarjetas del agente): el nivel con su color y el texto
// completo al pasar el mouse.
export const MarginWarningChip = ({ className, warning }: Omit<BoxProps, "option">) => {
  if (!warning) return null;
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11.5px] font-semibold", MARGIN_LEVEL_BOX[warning.level], className)}
      data-margin-level={warning.level}
      title={warning.text}
    >
      <span aria-hidden className={cn("size-[7px] rounded-full", MARGIN_LEVEL_DOT[warning.level])} />
      {warning.label}
    </span>
  );
};

type WarningProps = {
  className?: string;
  option?: string;
  priceMargin: number | null | undefined;
  thresholds: MarginThresholds;
};

// El aviso con los cortes de Configuración (Generador, editor y detalle).
export const BudgetMarginWarning = ({ priceMargin, thresholds, ...props }: WarningProps) => (
  <MarginWarningBox {...props} warning={marginWarning(priceMargin, thresholds)} />
);
