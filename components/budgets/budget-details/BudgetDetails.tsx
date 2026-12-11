"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BudgetHourlyPrice } from "@/components/budgets/common/BudgetHourlyPrice";
import { cn } from "@/lib/utils";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { BudgetFormValues, defaultBudgetValues } from "@/schemas/BudgetSchema";
import { BudgetProductProfitRow } from "@/components/budgets/common/BudgetProductProfitRow";
import { hasBse } from "@/lib/budget-bse";
import { readBudgetExtras } from "@/lib/budget-extras";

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
        products,
        personalVal,
        incidenceVal,
        companyVal,
        bseVal,
        leaveVal,
        overheadCost,
        totalContribsExtra,
        costBasisNoProducts,
        revenueAmountService,
        productRevenuePct,
        iraePercent,
        iraeAmountService,
        iraeAmountProducts,
        priceNoTaxService,
        ivaAmountService,
        finalPriceService,
        revenueAmountProducts,
        totalPreTaxWithProducts,
        totalIvaWithProducts,
        totalFinalWithProducts,
        hourlyPriceNoTaxService,
        hourlyPriceNoTaxWithProducts
    } = totals;

    const revenuePct = Number(values.revenue_percent) || 0;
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

                {/* Visual Contribution Breakdown */}
                <div className="space-y-2">
                    <h4 className="font-semibold text-sm">Desglose de Contribuciones</h4>
                    <div className="space-y-1 text-sm">
                        <div className={cn("flex justify-between", !values.personal_enabled && "opacity-50 line-through")}>
                            <span className="text-muted-foreground">Personales (Incluido)</span>
                            <span>${personalVal.toFixed(2)}</span>
                        </div>
                        <div className={cn("flex justify-between", !values.company_enabled && "text-muted-foreground")}>
                            <span className="text-muted-foreground">Patronales</span>
                            <span>${companyVal.toFixed(2)}</span>
                        </div>
                        <div className={cn("flex justify-between", !values.incidence_enabled && "text-muted-foreground")}>
                            <span className="text-muted-foreground">Aguinaldo y salario vacacional</span>
                            <span>${incidenceVal.toFixed(2)}</span>
                        </div>
                        {leaveVal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Licencia ({values.leave_contribution}%)</span>
                                <span>${leaveVal.toFixed(2)}</span>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">
                                {hasBse(values.bse_contribution) ? `BSE (${values.bse_contribution}%)` : "BSE (sin calcular)"}
                            </span>
                            <span>${bseVal.toFixed(2)}</span>
                        </div>
                    </div>
                    <div className="flex justify-between text-sm font-medium pt-1 border-t">
                        <span>Costo de contribuciones</span>
                        <span>${totalContribsExtra.toFixed(2)}</span>
                    </div>
                </div>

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
                        <span>Ganancia ({revenuePct}%)</span>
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
                {hasProducts && (
                    <>
                        <hr className="my-4 border-t" />
                        <div className="space-y-2">
                            <h4 className="font-semibold text-sm uppercase text-muted-foreground tracking-wider mb-2">
                                Productos
                            </h4>
                            <div className="space-y-2 pt-2">
                                <div className="flex justify-between text-sm">
                                    <span>Costo Productos</span>
                                    <span>${products.toFixed(2)}</span>
                                </div>
                                <BudgetProductProfitRow
                                    amount={revenueAmountProducts}
                                    percentage={productRevenuePct}
                                />
                                {iraeAmountProducts > 0 && (
                                    <div className="flex justify-between text-sm text-muted-foreground">
                                        <span>IRAE de productos</span>
                                        <span>${iraeAmountProducts.toFixed(2)}</span>
                                    </div>
                                )}

                                <div className="flex justify-between text-sm text-muted-foreground">
                                    <span>IVA ({ivaPct}%)</span>
                                    <span>${totalIvaWithProducts.toFixed(2)}</span>
                                </div>

                                <div className="flex justify-between text-sm font-medium">
                                    <span>Precio con IVA</span>
                                    <span>${totalFinalWithProducts.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    </>
                )}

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
