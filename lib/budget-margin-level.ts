// El aviso de margen bajo, por el margen sobre precio (ganancia ÷ precio sin
// IVA). Los cortes viven en Configuración → Presupuestos; sin fila, estos.
// Ningún nivel bloquea guardar ni publicar: solo avisa. Puro.

export type MarginThresholds = {
  // Abajo de este, "Margen bajo" (amarillo).
  marginLowPercent: number;
  // Abajo de este, "Margen muy bajo" (naranja).
  marginVeryLowPercent: number;
  // Abajo de este, "Margen crítico" (rojo).
  marginCriticalPercent: number;
};

export const DEFAULT_MARGIN_THRESHOLDS: MarginThresholds = {
  marginLowPercent: 20,
  marginVeryLowPercent: 15,
  marginCriticalPercent: 10,
};

export type MarginLevel = "ok" | "low" | "very_low" | "critical";
export type MarginWarningLevel = Exclude<MarginLevel, "ok">;

export const MARGIN_LEVEL_LABELS: Record<MarginWarningLevel, string> = {
  low: "Margen bajo",
  very_low: "Margen muy bajo",
  critical: "Margen crítico",
};

export const MARGIN_LEVEL_COLORS: Record<MarginWarningLevel, string> = {
  low: "amarillo",
  very_low: "naranja",
  critical: "rojo",
};

export const MARGIN_WARNING_LEVELS: MarginWarningLevel[] = ["low", "very_low", "critical"];

// Se compara con 2 decimales: 19,999 % se muestra 20,00 % y no avisa.
const toHundredths = (value: number) => Math.round(value * 100) / 100;

export const marginLevel = (
  priceMargin: number | null | undefined,
  thresholds: MarginThresholds = DEFAULT_MARGIN_THRESHOLDS
): MarginLevel => {
  if (priceMargin === null || priceMargin === undefined || !Number.isFinite(priceMargin)) return "ok";
  const value = toHundredths(priceMargin);
  if (value >= thresholds.marginLowPercent) return "ok";
  if (value >= thresholds.marginVeryLowPercent) return "low";
  if (value >= thresholds.marginCriticalPercent) return "very_low";
  return "critical";
};

// El rango de margen sobre precio de cada nivel, para filtrar la lista:
// [desde, hasta) en %. Medio centésimo abajo: marginLevel redondea a 2
// decimales, así 19,996 % no avisa y tampoco entra en "bajo".
const edge = (value: number) => value - 0.005;

export const marginLevelRange = (level: MarginWarningLevel, thresholds: MarginThresholds) => {
  if (level === "low") return { gte: edge(thresholds.marginVeryLowPercent), lt: edge(thresholds.marginLowPercent) };
  if (level === "very_low") return { gte: edge(thresholds.marginCriticalPercent), lt: edge(thresholds.marginVeryLowPercent) };
  return { lt: edge(thresholds.marginCriticalPercent) };
};

// Un porcentaje con coma: 1 decimal, o 2 si con 1 llegaría al corte que no
// alcanza (19,99 % no se muestra "20,0 %" al lado de "por debajo del 20 %").
export const formatMarginPercent = (value: number, decimals = 1) =>
  `${value.toLocaleString("es-UY", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}%`;

const formatThreshold = (value: number) => `${value.toLocaleString("es-UY", { maximumFractionDigits: 2 })}%`;

const limitFor = (level: MarginWarningLevel, thresholds: MarginThresholds) =>
  level === "low"
    ? thresholds.marginLowPercent
    : level === "very_low"
      ? thresholds.marginVeryLowPercent
      : thresholds.marginCriticalPercent;

export type MarginWarning = {
  level: MarginWarningLevel;
  label: string;
  // "Margen sobre precio 18,4% · por debajo del 20%"
  text: string;
};

export const marginWarning = (
  priceMargin: number | null | undefined,
  thresholds: MarginThresholds = DEFAULT_MARGIN_THRESHOLDS
): MarginWarning | null => {
  const level = marginLevel(priceMargin, thresholds);
  if (level === "ok" || priceMargin === null || priceMargin === undefined) return null;
  const limit = limitFor(level, thresholds);
  const oneDecimal = Math.round(priceMargin * 10) / 10;
  const shown = formatMarginPercent(priceMargin, oneDecimal >= limit ? 2 : 1);
  return {
    level,
    label: MARGIN_LEVEL_LABELS[level],
    text: `Margen sobre precio ${shown} · por debajo del ${formatThreshold(limit)}`,
  };
};

// Los cortes tienen que bajar: crítico < muy bajo < bajo.
export const areMarginThresholdsOrdered = (thresholds: MarginThresholds) =>
  thresholds.marginCriticalPercent < thresholds.marginVeryLowPercent &&
  thresholds.marginVeryLowPercent < thresholds.marginLowPercent;

// Los dos porcentajes juntos, con su nombre: nunca "margen" a secas.
// "20,1% del precio · 26,1% sobre el costo"
export const formatMarginPair = (pair: { priceMargin: number | null; costMarkup: number | null }) =>
  [
    pair.priceMargin === null ? null : `${formatMarginPercent(pair.priceMargin)} del precio`,
    pair.costMarkup === null ? null : `${formatMarginPercent(pair.costMarkup)} sobre el costo`,
  ]
    .filter(Boolean)
    .join(" · ");
