"use client";

import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Calculator, Plus } from "lucide-react";

import { formatBudgetMoney, formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { creatorOutlineButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { BudgetTransportRow } from "@/components/budgets/create-budget/transport/budget-transport-row";
import { isTicketsLine, shownTransportLines, withTicketsLine } from "@/components/budgets/create-budget/transport/transport-lines";
import { calculateEstimates } from "@/lib/budget-calculations";
import { transportCostOf } from "@/lib/budget-lines";
import { teamMonthlyTrips } from "@/lib/budget-team";
import { MAX_TRANSPORT_LINES, type BudgetTransportItem } from "@/schemas/budget-lines";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// El transporte del mes en las líneas que hagan falta. La lista se escribe
// entera con setValue: useFieldArray convierte null en [] al montarse, y un
// presupuesto con un monto suelto quedaría en $ 0 con solo abrirlo.
export const BudgetTransportField = () => {
  const { control, formState, getValues, register, setValue } = useFormContext<BudgetFormValues>();
  const [visits, visit_type, employees, team, items, looseCost] = useWatch({
    control,
    name: ["visits", "visit_type", "employees", "team", "transport_items", "transportation_cost"],
  });
  const [focusedLine, setFocusedLine] = useState<number | null>(null);

  // Sin un input propio, el formulario solo puede deshacer un campo registrado.
  useEffect(() => {
    register("transport_items");
    register("transportation_cost");
  }, [register]);

  const lines = shownTransportLines({ transport_items: items, transportation_cost: looseCost });
  const total = transportCostOf({ transport_items: items, transportation_cost: looseCost });
  const trips = teamMonthlyTrips({ visits, visit_type, employees, team });
  const errors = formState.errors.transport_items;
  const isFull = lines.length >= MAX_TRANSPORT_LINES;

  const change = (next: BudgetTransportItem[], focus: number | null = null) => {
    setFocusedLine(focus);
    // Validar recién después de un error: una línea nueva no nace en rojo.
    setValue("transport_items", next, { shouldDirty: true, shouldValidate: Boolean(errors) });
  };
  const edit = (index: number, patch: Partial<BudgetTransportItem>) =>
    change(lines.map((line, position) => (position === index ? { ...line, ...patch } : line)));
  const calculateTickets = () => change(withTicketsLine(items, calculateEstimates(getValues()).transportation_cost));

  return (
    <div aria-labelledby="budget-transport-title" className="flex flex-col gap-2.5" role="group">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-semibold text-ops-text" id="budget-transport-title">
          Transporte
        </span>
        <span className="text-[12.5px] font-semibold tabular-nums text-ops-text-muted">{formatBudgetMoney(total)} en el mes</span>
      </div>
      {lines.map((line, index) => (
        <BudgetTransportRow
          autoFocus={index === focusedLine}
          error={errors?.[index]?.name?.message ?? errors?.[index]?.amount?.message}
          item={line}
          key={index}
          onChange={(patch) => edit(index, patch)}
          onRemove={() => change(lines.filter((_, position) => position !== index))}
          position={index + 1}
        />
      ))}
      <div className="flex flex-wrap gap-2">
        <button
          className="inline-flex h-11 flex-[1_1_180px] items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-ops-border text-[13.5px] font-semibold text-ops-bamboo-strong hover:bg-ops-bamboo-soft disabled:opacity-60"
          disabled={isFull}
          onClick={() => change([...lines, { name: "", amount: 0 }], lines.length)}
          type="button"
        >
          <Plus className="size-4" />
          Agregar transporte
        </button>
        <button
          className={`${creatorOutlineButtonClass} flex-[1_1_180px]`}
          disabled={isFull && !lines.some(isTicketsLine)}
          onClick={calculateTickets}
          type="button"
        >
          <Calculator className="size-4" />
          Calcular boletos
        </button>
      </div>
      <p className="text-[12.5px] text-ops-text-muted">
        Boletos del equipo: {formatBudgetNumber(trips)} viajes en el mes × $ 52 = {formatBudgetMoney(trips * 52)}.
        {!items && lines.length ? " Calcularlos reemplaza este monto suelto." : " Calcularlos no toca las otras líneas."}
      </p>
    </div>
  );
};
