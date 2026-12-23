import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { storedOptionMarginColumns } from "@/lib/budget-option-margins";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Las opciones que guardan crear y editar: con productos (solo si hay) y sin
// productos (siempre). Un aporte apagado se guarda en 0; el BSE y el IRAE van
// tal cual (null es un presupuesto guardado antes, sin calcular). La ganancia
// guardada es la de después del IRAE: el IRAE va arriba del precio. Cada
// opción guarda con qué se pidió el precio y sus dos porcentajes de ganancia.
// El transporte y los productos guardan sus líneas y, en el número suelto, su
// suma; sin líneas (null) la columna no se manda y queda NULL.
export const buildBudgetOptionRows = (values: BudgetFormValues) => {
    const withMargins = <T extends Parameters<typeof storedOptionMarginColumns>[0]>(row: T) => ({
        ...row,
        ...storedOptionMarginColumns(row),
    });
    const {
        priceNoTaxService,
        products,
        revenueAmountProducts,
        revenueAmountService,
        transport,
    } = calculateBudgetTotals(values);
    const shared = {
        visits: values.visits,
        visit_type: values.visit_type,
        hours_per_visit: values.hours_per_visit,
        nominal_hour: values.nominal_hour,
        nominal_salary: values.nominal_salary,
        employees: values.employees,
        team: values.team ?? [],
        incidence_contribution: values.incidence_enabled ? values.incidence_contribution : 0,
        company_contribution: values.company_enabled ? values.company_contribution : 0,
        personal_contribution: values.personal_enabled ? values.personal_contribution : 0,
        bse_contribution: values.bse_contribution,
        irae_percent: values.irae_percent,
        leave_contribution: values.leave_contribution,
        overhead_per_hour: values.overhead_per_hour,
        transportation_cost: transport,
        transport_items: values.transport_items ?? undefined,
        extras: values.extras,
        revenue_percent: values.revenue_percent,
        margin_mode: values.margin_mode,
        iva: values.iva,
    };

    return [
        ...(products > 0
            ? [withMargins({
                ...shared,
                has_products: true,
                products_price: products,
                product_items: values.product_items ?? undefined,
                products_iva: values.products_iva,
                products_revenue_percent: values.products_revenue_percent,
                price: values.price,
                profit: revenueAmountService + revenueAmountProducts,
            })]
            : []),
        withMargins({
            ...shared,
            has_products: false,
            products_price: 0,
            products_iva: 0,
            products_revenue_percent: 0,
            price: priceNoTaxService + (priceNoTaxService * (values.iva / 100)),
            profit: revenueAmountService,
        }),
    ];
};
