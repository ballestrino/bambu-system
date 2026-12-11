import { hasBse } from "@/lib/budget-bse";
import type { calculateBudgetTotals } from "@/lib/budget-calculations";
import { cn } from "@/lib/utils";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

type Totals = ReturnType<typeof calculateBudgetTotals>;

// El desglose de aportes y cargas de BudgetDetails.
export const BudgetDetailsContributions = ({ values, totals }: { values: BudgetFormValues; totals: Totals }) => (
    <div className="space-y-2">
        <h4 className="font-semibold text-sm">Desglose de Contribuciones</h4>
        <div className="space-y-1 text-sm">
            <div className={cn("flex justify-between", !values.personal_enabled && "opacity-50 line-through")}>
                <span className="text-muted-foreground">Personales (Incluido)</span>
                <span>${totals.personalVal.toFixed(2)}</span>
            </div>
            <div className={cn("flex justify-between", !values.company_enabled && "text-muted-foreground")}>
                <span className="text-muted-foreground">Patronales</span>
                <span>${totals.companyVal.toFixed(2)}</span>
            </div>
            <div className={cn("flex justify-between", !values.incidence_enabled && "text-muted-foreground")}>
                <span className="text-muted-foreground">Aguinaldo y salario vacacional</span>
                <span>${totals.incidenceVal.toFixed(2)}</span>
            </div>
            {totals.leaveVal > 0 && (
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Licencia ({values.leave_contribution}%)</span>
                    <span>${totals.leaveVal.toFixed(2)}</span>
                </div>
            )}
            <div className="flex justify-between">
                <span className="text-muted-foreground">
                    {hasBse(values.bse_contribution) ? `BSE (${values.bse_contribution}%)` : "BSE (sin calcular)"}
                </span>
                <span>${totals.bseVal.toFixed(2)}</span>
            </div>
        </div>
        <div className="flex justify-between text-sm font-medium pt-1 border-t">
            <span>Costo de contribuciones</span>
            <span>${totals.totalContribsExtra.toFixed(2)}</span>
        </div>
    </div>
);
