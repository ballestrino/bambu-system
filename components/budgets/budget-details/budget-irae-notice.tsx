import Link from "next/link";
import { Calculator } from "lucide-react";

import { Button } from "@/components/ui/button";
import { IRAE_DEFAULT_LABEL } from "@/lib/budget-irae";

// Un presupuesto guardado antes del IRAE: su precio no lo incluye. Lo manda al
// editor, en el precio, donde "Calcular IRAE" lo saca de la ganancia y el
// precio queda igual.
export const BudgetIraeNotice = ({ slug }: { slug: string }) => (
  <div className="flex flex-col gap-3 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="space-y-1">
      <p className="text-sm font-semibold">Este presupuesto no tiene el IRAE calculado</p>
      <p className="text-sm text-muted-foreground">
        Desde el régimen general se paga {IRAE_DEFAULT_LABEL} de lo facturado sin IVA. Calcularlo lo saca de la ganancia: el precio
        no cambia.
      </p>
    </div>
    <Button asChild className="shrink-0" variant="outline">
      <Link href={`/dashboard/budgets/edit/${slug}?seccion=precio`}>
        <Calculator className="size-4" />
        Calcular IRAE
      </Link>
    </Button>
  </div>
);
