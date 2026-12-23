"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BudgetHourlyPrice } from "@/components/budgets/common/BudgetHourlyPrice";
import { cn } from "@/lib/utils";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { BudgetFormValues, defaultBudgetValues } from "@/schemas/BudgetSchema";
import { BudgetDetailsContributions } from "@/components/budgets/budget-details/budget-details-contributions";
import { BudgetDetailsProducts } from "@/components/budgets/budget-details/budget-details-products";
import { readBudgetExtras } from "@/lib/budget-extras";
import { marginsFromTotals } from "@/lib/budget-margin";
import { formatMarginPair } from "@/lib/budget-margin-level";

type BudgetDetailsOption = Partial<Omit<BudgetFormValues, "extras">> & {
    extras?: unknown;
    has_products?: boolean;
};

interface BudgetDetailsProps {
    option: BudgetDetailsOption;
    title?: string;
}

export const BudgetDetails = ({ option, title }: BudgetDetailsProps) => {
    const values: BudgetFormValues = {
        ...defaultBudgetValues,
        ...option,
        extras: readBudgetExtras(option.extras),
        // Sin el campo (una opción vieja) es un presupuesto sin BSE, no el 5% por defecto.
        bse_contribution: option.bse_contribution ?? null,
        // Ni IRAE: su precio no lo incluye.
        irae_percent: option.irae_percent ?? null,
        // Ni licencia ni gastos generales.
        leave_contribution: option.leave_contribution ?? null,
        overhead_per_hour: option.overhead_per_hour ?? null,
    };

    const totals = calculateBudgetTotals(values);

    const {
        totalHours,
        transport,
        extrasCost,
        overheadCost,
        costBasisNoProducts,
        revenueAmountService,
        iraePercent,
        iraeAmountService,
        priceNoTaxService,
        ivaAmountService,
        finalPriceService,
        totalPreTaxWithProducts,
        hourlyPriceNoTaxService,
        hourlyPriceNoTaxWithProducts
    } = totals;

    // Ganancia del servicio: margen sobre precio y recargo sobre costo.
    const serviceMargins = formatMarginPair(marginsFromTotals(totals).service);
    const ivaPct = Number(values.iva) || 0;
    const hasProducts = option.has_products;

    const finalPricePreTax = hasProducts ? totalPreTaxWithProducts : priceNoTaxService;
    const finalHourlyPricePreTax = hasProducts ? hourlyPriceNoTaxWithProducts : hourlyPriceNoTaxService;

    return (
        <Card className={cn("h-full max-h-[calc(92vh)] gap-2 pt-4 shadow-lg overflow-y-auto", hasProducts ? "border-l-4 border-l-blue-500" : "border-l-4 border-l-gray-400")}>
            <CardHeader>
                <CardTitle className="flex justify-between items-center text-xl">
                    <span>{title || (hasProducts ? "Con Productos" : "Sin Productos")}</span>
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
                {/* General Info */}
                <hr className="border-t" />
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <p className="text-muted-foreground">Visitas</p>
                        <p className="font-medium">
                            {values.visits || 0} {
                                values.visit_type === 'week' ? (Number(values.visits) === 1 ? 'vez por semana' : 'veces por semana') :
                                    values.visit_type === 'month' ? (Number(values.visits) === 1 ? 'vez al mes' : 'veces al mes') :
                                        (Number(values.visits) === 1 ? 'día' : 'días')
                            }
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">Hora Nominal</p>
                        <p className="font-medium">${values.nominal_hour || 0}</p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">Horas/Visita</p>
                        <p className="font-medium">{values.hours_per_visit || 0}</p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">Horas Totales</p>
                        <p className="font-medium">{totalHours.toFixed(2)} hrs</p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">Transporte</p>
                        <p className="font-medium">${transport.toFixed(2)}</p>
                    </div>
                    {overheadCost > 0 && (
                        <div>
                            <p className="text-muted-foreground">Gastos generales</p>
                            <p className="font-medium">${overheadCost.toFixed(2)}</p>
                        </div>
                    )}
                    {extrasCost > 0 && (
                        <div>
                            <p className="text-muted-foreground">Extras</p>
                            <p className="font-medium">${extrasCost.toFixed(2)}</p>
                        </div>
                    )}
                    <BudgetHourlyPrice
                        amount={finalHourlyPricePreTax}
                        tone={hasProducts ? "blue" : "gray"}
                    />
                </div>

                <hr className="my-2 border-t" />

                <BudgetDetailsContributions totals={totals} values={values} />

                <hr className="my-2 border-t" />

                {/* Service Costs */}
                <div className="space-y-2 pt-2">
                    <h4 className="font-semibold text-sm uppercase text-muted-foreground tracking-wider mb-2">
                        Detalle del Servicio
                    </h4>
                    <div className="flex justify-between text-sm">
                        <span>Subtotal (Costos)</span>
                        <span>${costBasisNoProducts.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-green-600">
                        <span>Ganancia ({serviceMargins})</span>
                        <span>${revenueAmountService.toFixed(2)}</span>
                    </div>
                    {iraeAmountService > 0 && (
                        <div className="flex justify-between text-sm text-muted-foreground">
                            <span>IRAE ({iraePercent}% del precio)</span>
                            <span>${iraeAmountService.toFixed(2)}</span>
                        </div>
                    )}

                    {/* If NO products, we show taxes/totals here */}
                    {!hasProducts && (
                        <>
                            <div className="flex justify-between text-sm text-muted-foreground">
                                <span>IVA ({ivaPct}%)</span>
                                <span>${ivaAmountService.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm font-medium">
                                <span>Precio con IVA</span>
                                <span>${finalPriceService.toFixed(2)}</span>
                            </div>
                        </>
                    )}
                </div>

                {/* Products Section - Only if hasProducts is true */}
                {hasProducts && <BudgetDetailsProducts ivaPct={ivaPct} totals={totals} />}

                <hr className="my-2 border-t" />

                {/* Final Price Display */}
                <div className="flex justify-between items-end">
                    <span className="font-bold">Precio sin IVA</span>
                    <span className={cn("text-2xl font-bold", hasProducts ? "text-blue-600" : "text-gray-600")}>
                        ${finalPricePreTax.toFixed(2)}
                    </span>
                </div>
            </CardContent>
        </Card>
    );
};
