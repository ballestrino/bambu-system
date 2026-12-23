import { formatLineCostsForAI, formatTeamForAI, type BudgetLinesSource } from "@/lib/agent/budget-context-lines";
import { hasBse } from "@/lib/budget-bse";
import { hasIrae } from "@/lib/budget-irae";
import { readBudgetExtras } from "@/lib/budget-extras";
import { productsCostOf } from "@/lib/budget-lines";
import { hasBudgetValue } from "@/lib/budget-real-cost";


interface BudgetOption extends BudgetLinesSource {
    has_products: boolean;
    price: number;
    iva: number;
    products_price?: number;
    visits?: number;
    visit_type?: string;
    hours_per_visit?: number;
    employees?: number;
    nominal_hour?: number;
    extras?: unknown;
    bse_contribution?: number | null;
    irae_percent?: number | null;
    leave_contribution?: number | null;
    overhead_per_hour?: number | null;
    margin_mode?: string;
    price_margin?: number | null;
    cost_markup?: number | null;
}

export interface BudgetContext {
    name?: string;
    description?: string;
    budgetOptions?: BudgetOption[];
    price?: number;
    iva?: number;
    products_price?: number;
    has_products?: boolean;
    visits?: number;
    visit_type?: string;
    hours_per_visit?: number;
    [key: string]: unknown;
}

// Los extras, el BSE y el IRAE: el modelo los puede cambiar (extras,
// bse_contribution, calculateBse, calculateIrae) y tiene que saber que están.
type ExtraCostsSource = {
    extras?: unknown;
    bse_contribution?: number | null;
    irae_percent?: number | null;
    leave_contribution?: number | null;
    overhead_per_hour?: number | null;
};

function formatExtraCosts(source: ExtraCostsSource): string {
    const extras = readBudgetExtras(source.extras);
    const extrasText = extras.length
        ? extras.map((extra) => `     - ${extra.name}: $${extra.amount.toFixed(2)}`).join('\n')
        : '     - Sin extras';
    const bseText = hasBse(source.bse_contribution)
        ? `${source.bse_contribution}% del sueldo nominal`
        : 'sin calcular (presupuesto anterior al BSE; calculateBse lo agrega sacándolo de la ganancia, con el mismo precio)';
    const iraeText = hasIrae(source.irae_percent)
        ? `${source.irae_percent}% de lo facturado sin IVA, incluido en el precio`
        : 'sin calcular (presupuesto anterior al IRAE: su precio no lo incluye; calculateIrae lo agrega sacándolo de la ganancia, con el mismo precio)';
    const leaveText = hasBudgetValue(source.leave_contribution)
        ? `${source.leave_contribution}% de la mano de obra`
        : 'sin sumar (presupuesto anterior a la licencia: su precio no la cubre)';
    const overheadText = hasBudgetValue(source.overhead_per_hour)
        ? `$${source.overhead_per_hour} por hora del mes`
        : 'sin sumar (presupuesto anterior: su precio no los cubre)';
    return `   Extras del mes:\n${extrasText}\n   Licencia: ${leaveText}\n   Gastos generales: ${overheadText}\n   BSE: ${bseText}\n   IRAE: ${iraeText}`;
}

// Los dos porcentajes guardados de la opción, con su nombre: el modelo no
// tiene que decir "margen" a secas.
function formatOptionMargins(opt: BudgetOption): string {
    const priceMargin = typeof opt.price_margin === "number" ? opt.price_margin : null;
    const costMarkup = typeof opt.cost_markup === "number" ? opt.cost_markup : null;
    if (priceMargin === null && costMarkup === null) return "";
    const parts = [
        priceMargin === null ? null : `margen sobre precio ${priceMargin.toFixed(2)}%`,
        costMarkup === null ? null : `recargo sobre costo ${costMarkup.toFixed(2)}%`,
    ].filter(Boolean).join(" · ");
    const mode = opt.margin_mode === "price_margin" ? "margen sobre precio" : "recargo sobre costo";
    return `
     - Ganancia: ${parts} (se calculó por ${mode})`;
}

function formatScope(visits?: number, visitType?: string, hours?: number): string {
    if (!visits || !visitType || !hours) return "No especificado";
    
    const typeMap: Record<string, string> = {
        'week': 'semana',
        'month': 'mes',
        'days': 'días puntuales'
    };
    
    const translatedType = typeMap[visitType] || visitType;
    const frequency = visits === 1 ? `1 vez por ${translatedType}` : `${visits} veces por ${translatedType}`;
    
    return `${frequency}, ${hours} horas por visita.`;
}

export function formatBudgetForAI(budget: BudgetContext): string {
    if (!budget) return "No hay información del presupuesto disponible.";

    let optionsText = "";
    let scopeText = "";
    let extraCostsText = "";

    // Helper to calculate prices from Total + Rate
    const calculatePrices = (totalPrice: number, ivaRate: number) => {
        // If ivaRate is 22, divisor is 1.22
        const divisor = 1 + (ivaRate / 100);
        const priceNoIva = totalPrice / divisor;
        const ivaAmount = totalPrice - priceNoIva;
        return { priceNoIva, ivaAmount, totalPrice };
    };

    if (Array.isArray(budget.budgetOptions) && budget.budgetOptions.length > 0) {
        // Assume scope is similar across options or take from the first one as representative
        // (In this domain, products usually don't change the visit frequency)
        const firstOpt = budget.budgetOptions[0];
        scopeText = formatScope(firstOpt.visits, firstOpt.visit_type, firstOpt.hours_per_visit) + formatTeamForAI(firstOpt);
        // Los productos están solo en la opción que los lleva.
        const linesOpt = budget.budgetOptions.find((opt) => opt.has_products) ?? firstOpt;
        extraCostsText = `${formatLineCostsForAI(linesOpt)}\n${formatExtraCosts(firstOpt)}`;
        
        optionsText = budget.budgetOptions.map((opt, index) => {
            const type = opt.has_products ? "Con Productos" : "Sin Productos";
            
            // `opt.price` is the Final Price (Con IVA)
            // `opt.iva` is the Rate (e.g. 22)
            const rawPrice = Number(opt.price || 0);
            const rawIvaRate = Number(opt.iva || 0);
            
            const { priceNoIva, ivaAmount, totalPrice } = calculatePrices(rawPrice, rawIvaRate);

            return `   OPCIÓN ${index + 1} - ${type}:
     - Precio SIN IVA: $${priceNoIva.toFixed(2)}
     - Monto IVA (${rawIvaRate}%): $${ivaAmount.toFixed(2)}
     - Precio FINAL (Con IVA): $${totalPrice.toFixed(2)}${formatOptionMargins(opt)}`;
        }).join('\n\n');
    } 
    else {
        scopeText = formatScope(budget.visits, budget.visit_type, budget.hours_per_visit) + formatTeamForAI(budget);
        extraCostsText = `${formatLineCostsForAI(budget)}\n${formatExtraCosts({
            extras: budget.extras,
            bse_contribution: budget.bse_contribution as number | null | undefined,
            irae_percent: budget.irae_percent as number | null | undefined,
            leave_contribution: budget.leave_contribution as number | null | undefined,
            overhead_per_hour: budget.overhead_per_hour as number | null | undefined,
        })}`;
        
        // Form Data case: `price` is Final Price. `iva` is Rate.
        const rawPrice = Number(budget.price || 0);
        const rawIvaRate = Number(budget.iva || 0);
        
        const { priceNoIva, ivaAmount, totalPrice } = calculatePrices(rawPrice, rawIvaRate);
        
        const hasProducts = productsCostOf(budget) > 0;
        const type = hasProducts ? "Con Productos (Según configuración actual)" : "Sin Productos (Según configuración actual)";

        optionsText = `   CONFIGURACIÓN ACTUAL DEL FORMULARIO (${type}):
     - Precio SIN IVA: $${priceNoIva.toFixed(2)}
     - Monto IVA (${rawIvaRate}%): $${ivaAmount.toFixed(2)}
     - Precio FINAL (Con IVA): ${totalPrice.toFixed(2)}`;
    }

    return `
INFORMACIÓN DETALLADA DEL PRESUPUESTO:

Nombre del Servicio: ${budget.name || 'Sin nombre'}
Descripción: ${budget.description || 'Sin descripción'}

DETALLE DEL ALCANCE (Horarios y Frecuencia):
${scopeText}

COSTOS EXTRA:
${extraCostsText}

DETALLE DE PRECIOS:
${optionsText}

NOTAS PARA EL ASISTENTE:
- Si hay "Sin Productos" y "Con Productos", ofrece ambas opciones.
- Si solo hay una opción (ej. desde el formulario), presenta esa única opción claramente.
- Los precios para clientes van sin IVA seguidos de "+ IVA", sin notas sobre el régimen de IVA.
`.trim();
}
