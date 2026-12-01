import type { InvoiceItemPayload } from "@/lib/billing/invoice-mapping";

// Régimen general desde el 16/11/2026 (docs/billing-general-regime.md): toda
// línea nueva va con la tasa básica (indicador 3, 22 %). El 16 (IVA mínimo,
// Literal E) queda solo en lo emitido hasta el 15/11, que se sigue leyendo.
export const DEFAULT_INDICATOR = 3;
export const IVA_MINIMO_INDICATOR = 16;
export const GENERAL_REGIME_START = new Date(Date.UTC(2026, 10, 16));

export const IVA_MINIMO_LINE_ERROR = "Esta línea es de IVA mínimo: pasala a 22 %";
export const BEFORE_GENERAL_REGIME_ERROR = "Antes del 16/11 Bambú era IVA mínimo: emitila desde el panel de Biller";

export const hasIvaMinimoItems = (items: Pick<InvoiceItemPayload, "indicador_facturacion">[] | null | undefined) =>
  Boolean(items?.some((item) => item.indicador_facturacion === IVA_MINIMO_INDICATOR));

// Una línea de IVA mínimo pasa a 22 % con el mismo precio sin IVA: el total
// sube el IVA (decisión del usuario, Bambú no lo absorbe).
export const toGeneralRegimeItems = <T extends Pick<InvoiceItemPayload, "indicador_facturacion">>(items: T[]) =>
  items.map((item) =>
    item.indicador_facturacion === IVA_MINIMO_INDICATOR ? { ...item, indicador_facturacion: DEFAULT_INDICATOR } : item
  );
