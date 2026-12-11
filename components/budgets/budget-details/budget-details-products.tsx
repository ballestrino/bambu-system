import { BudgetProductProfitRow } from "@/components/budgets/common/BudgetProductProfitRow";
import type { calculateBudgetTotals } from "@/lib/budget-calculations";

type Totals = ReturnType<typeof calculateBudgetTotals>;

// La sección de productos de BudgetDetails (solo en la opción con productos).
export const BudgetDetailsProducts = ({ totals, ivaPct }: { totals: Totals; ivaPct: number }) => (
    <>
        <hr className="my-4 border-t" />
        <div className="space-y-2">
            <h4 className="font-semibold text-sm uppercase text-muted-foreground tracking-wider mb-2">
                Productos
            </h4>
            <div className="space-y-2 pt-2">
                <div className="flex justify-between text-sm">
                    <span>Costo Productos</span>
                    <span>${totals.products.toFixed(2)}</span>
                </div>
                <BudgetProductProfitRow
                    amount={totals.revenueAmountProducts}
                    percentage={totals.productRevenuePct}
                />
                {totals.iraeAmountProducts > 0 && (
                    <div className="flex justify-between text-sm text-muted-foreground">
                        <span>IRAE de productos</span>
                        <span>${totals.iraeAmountProducts.toFixed(2)}</span>
                    </div>
                )}

                <div className="flex justify-between text-sm text-muted-foreground">
                    <span>IVA ({ivaPct}%)</span>
                    <span>${totals.totalIvaWithProducts.toFixed(2)}</span>
                </div>

                <div className="flex justify-between text-sm font-medium">
                    <span>Precio con IVA</span>
                    <span>${totals.totalFinalWithProducts.toFixed(2)}</span>
                </div>
            </div>
        </div>
    </>
);
