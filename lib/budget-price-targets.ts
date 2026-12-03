// Los precios objetivo (total o por hora) y la parte del IRAE: de un precio
// sin IVA sale el margen del servicio que lo da. Puro.

const REVENUE_PERCENT_PRECISION = 6;

const roundRevenuePercent = (value: number) => {
    const factor = 10 ** REVENUE_PERCENT_PRECISION;
    return Math.round(value * factor) / factor;
};

// El IRAE como fracción del precio sin IVA. null (presupuesto anterior al
// IRAE) es 0; el tope evita dividir por 0 con un valor absurdo.
export const readIraeRate = (value: unknown) =>
    Math.min(Math.max(Number(value) || 0, 0), 50) / 100;

export type HourlyTargetResult = {
    canCalculate: boolean;
    minimumHourlyPrice: number;
    minimumServicePrice: number;
    normalizedHourlyPrice: number;
    normalizedServicePrice: number;
    revenuePercent: number;
    wasClamped: boolean;
};

// El IRAE va dentro del precio: precio = costo × (1 + ganancia) / (1 − IRAE).
// El piso sin ganancia es el costo más su IRAE. iraePercent en %, como el form.
export const calculateRevenuePercentForHourlyTarget = (
    targetHourlyPrice: number,
    totalHours: number,
    serviceCost: number,
    iraePercent: unknown = 0
): HourlyTargetResult => {
    if (totalHours <= 0 || serviceCost <= 0) {
        return {
            canCalculate: false,
            minimumHourlyPrice: 0,
            minimumServicePrice: 0,
            normalizedHourlyPrice: 0,
            normalizedServicePrice: 0,
            revenuePercent: 0,
            wasClamped: false,
        };
    }

    const keptShare = 1 - readIraeRate(iraePercent);
    const minimumServicePrice = serviceCost / keptShare;
    const minimumHourlyPrice = minimumServicePrice / totalHours;
    const safeTarget = Number.isFinite(targetHourlyPrice) ? targetHourlyPrice : 0;
    const normalizedHourlyPrice = Math.max(safeTarget, minimumHourlyPrice);
    const revenuePercent = Math.max(
        0,
        ((normalizedHourlyPrice * totalHours * keptShare) / serviceCost - 1) * 100
    );

    return {
        canCalculate: true,
        minimumHourlyPrice,
        minimumServicePrice,
        normalizedHourlyPrice,
        normalizedServicePrice: normalizedHourlyPrice * totalHours,
        revenuePercent: roundRevenuePercent(revenuePercent),
        wasClamped: safeTarget < minimumHourlyPrice,
    };
};

export const calculateRevenuePercentForServiceTarget = (
    targetServicePrice: number,
    totalHours: number,
    serviceCost: number,
    iraePercent: unknown = 0
) => calculateRevenuePercentForHourlyTarget(
    totalHours > 0 ? targetServicePrice / totalHours : 0,
    totalHours,
    serviceCost,
    iraePercent
);
