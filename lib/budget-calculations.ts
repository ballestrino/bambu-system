import { BudgetFormValues } from "@/schemas/BudgetSchema";
import { sumBudgetExtras } from "@/lib/budget-extras";
import { readIraeRate } from "@/lib/budget-price-targets";

export const PRODUCT_MARGIN_PCT = 15;
export {
    calculateRevenuePercentForHourlyTarget,
    calculateRevenuePercentForServiceTarget,
    readIraeRate,
    type HourlyTargetResult,
} from "@/lib/budget-price-targets";

export const calculateEffectiveVisits = (visits: number, type: string) => {
    if (type === "week") {
        return visits * 4.32;
    }
    return visits;
};

// Los extras llegan como el formulario los tiene o como el JSON guardado en la
// opción: se leen sin confiar en su forma.
export type BudgetCalculationValues = Partial<Omit<BudgetFormValues, "extras">> & {
    extras?: unknown;
};

export const calculateEstimates = (values: BudgetCalculationValues) => {
    const visits = Number(values.visits) || 0;
    const hours = Number(values.hours_per_visit) || 0;
    const employees = Number(values.employees) || 1;
    const visitType = values.visit_type || "days";

    const effectiveVisits = calculateEffectiveVisits(visits, visitType);
    
    // Transporte: visitas del mes × empleados × $ 52. Productos: $ 175 cada 4 horas.
    const transportCost = effectiveVisits * employees * 52;
    const totalHours = effectiveVisits * hours * employees;
    const productPrice = (totalHours / 4) * 175;

    return {
        transportation_cost: Number(transportCost.toFixed(2)),
        products_price: Number(productPrice.toFixed(2))
    };
};

export const calculateBudgetTotals = (values: BudgetCalculationValues) => {
    // 1. Safe Defaults
    const visits = Number(values.visits) || 0;
    const visitType = values.visit_type || "days";
    const hours = Number(values.hours_per_visit) || 0;
    const rate = Number(values.nominal_hour) || 0;
    const employees = Number(values.employees) || 1;
    const transport = Number(values.transportation_cost) || 0;
    const products = Number(values.products_price) || 0;
    const extrasCost = sumBudgetExtras(values.extras);
    const revenuePct = Number(values.revenue_percent) || 0;
    const productRevenuePct = Number(values.products_revenue_percent) || 0;
    const ivaPct = Number(values.iva) || 22; // Default to 22 if not set
    // IRAE: % de lo facturado sin IVA. Se suma al precio y la ganancia queda igual.
    const iraeRate = readIraeRate(values.irae_percent);

    // 2. Base Calculations
    const effectiveVisits = calculateEffectiveVisits(visits, visitType);
    
    // Aportes personales apagados: la hora nominal se descuenta 18,1%.
    const personalContributionsEnabled = values.personal_enabled ?? false;
    let effectiveRate = rate;

    if (!personalContributionsEnabled) {
        effectiveRate = rate * (1 - 0.181);
    }
    
    const totalHours = effectiveVisits * hours * employees;
    const laborCost = totalHours * effectiveRate;

    // 3. Contributions (personal ones are inside the rate, not added)
    const personalPct = personalContributionsEnabled ? (Number(values.personal_contribution) || 0) / 100 : 0;
    const personalVal = laborCost * personalPct;

    const incidencePct = values.incidence_enabled ? (Number(values.incidence_contribution) || 0) / 100 : 0;
    const companyPct = values.company_enabled ? (Number(values.company_contribution) || 0) / 100 : 0;

    const incidenceVal = laborCost * incidencePct;
    const companyVal = laborCost * companyPct;
    // BSE: % del sueldo nominal (horas × hora nominal), sin el descuento de
    // los aportes personales apagados. null (presupuesto anterior al BSE) no suma.
    const bsePct = (Number(values.bse_contribution) || 0) / 100;
    const bseVal = totalHours * rate * bsePct;

    // Licencia: % de la mano de obra, como aguinaldo y salario vacacional.
    // null (presupuesto anterior a la licencia) no suma.
    const leavePct = (Number(values.leave_contribution) || 0) / 100;
    const leaveVal = laborCost * leavePct;

    const totalContribsExtra = incidenceVal + companyVal + bseVal + leaveVal;

    // Gastos generales: $ por hora del mes. null (anterior) no suma.
    const overheadPerHour = Math.max(0, Number(values.overhead_per_hour) || 0);
    const overheadCost = totalHours * overheadPerHour;

    // 4. Service Cost Basis
    const costBasisNoProducts = laborCost + totalContribsExtra + transport + extrasCost + overheadCost;

    // 5. Service Revenue & Price (the IRAE is a share of the price itself)
    const revenueAmountService = costBasisNoProducts * (revenuePct / 100);
    const priceNoTaxService = (costBasisNoProducts + revenueAmountService) / (1 - iraeRate);
    const iraeAmountService = priceNoTaxService * iraeRate;
    const ivaAmountService = priceNoTaxService * (ivaPct / 100);
    const finalPriceService = priceNoTaxService + ivaAmountService;

    // 6. Product Calculations
    const revenueAmountProducts = products * (productRevenuePct / 100);
    const priceNoTaxProducts = (products + revenueAmountProducts) / (1 - iraeRate);
    const iraeAmountProducts = priceNoTaxProducts * iraeRate;
    
    // 7. Totals (Service + Products)
    const totalPreTaxWithProducts = priceNoTaxService + priceNoTaxProducts;
    const totalIraeWithProducts = iraeAmountService + iraeAmountProducts;
    const totalIvaWithProducts = totalPreTaxWithProducts * (ivaPct / 100);
    const totalFinalWithProducts = totalPreTaxWithProducts + totalIvaWithProducts;
    const hourlyPriceNoTaxService = totalHours > 0 ? priceNoTaxService / totalHours : 0;
    const hourlyPriceNoTaxWithProducts = totalHours > 0 ? totalPreTaxWithProducts / totalHours : 0;

    return {
        totalHours,
        laborCost,
        transport,
        extrasCost,
        products,
        personalVal,
        incidenceVal,
        companyVal,
        bseVal,
        leaveVal,
        totalContribsExtra,
        overheadPerHour,
        overheadCost,
        costBasisNoProducts,
        revenueAmountService,
        productRevenuePct,
        iraePercent: iraeRate * 100,
        iraeAmountService,
        iraeAmountProducts,
        totalIraeWithProducts,
        priceNoTaxService,
        ivaAmountService,
        finalPriceService,
        revenueAmountProducts,
        priceNoTaxProducts,
        totalPreTaxWithProducts,
        totalIvaWithProducts,
        totalFinalWithProducts,
        hourlyPriceNoTaxService,
        hourlyPriceNoTaxWithProducts
    };
};
