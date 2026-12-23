"use client";

import { useId, useState, type KeyboardEvent } from "react";

import { readNumberPreference, saveNumberPreference } from "@/components/budgets/common/number-preference";
import { formatBudgetDecimal, formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import {
  CreatorAffixInput,
  CreatorField,
  creatorOutlineButtonClass,
  creatorPrimaryButtonClass,
} from "@/components/budgets/create-budget/creator-ui";
import { DEFAULT_TICKET_PRICE } from "@/lib/budget-tickets";

type BudgetTicketsPanelProps = {
  onApply: (price: number) => void;
  onCancel: () => void;
  // Lo que da ese precio en el mes.
  costOf: (price: number) => number;
  note: string;
  trips: number;
};

// "Calcular boletos" pide el precio y muestra la cuenta antes de cargarla.
export const BudgetTicketsPanel = ({ costOf, note, onApply, onCancel, trips }: BudgetTicketsPanelProps) => {
  const id = useId();
  const [text, setText] = useState(() => String(readNumberPreference("ticketPrice", DEFAULT_TICKET_PRICE)));
  const price = Number(text);
  const isValid = text.trim() !== "" && price > 0;

  const apply = () => {
    if (!isValid) return;
    saveNumberPreference("ticketPrice", price);
    onApply(price);
  };
  // Enter acá carga los boletos, no guarda el presupuesto.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Enter") apply();
    else onCancel();
  };

  return (
    <div
      aria-label="Calcular boletos"
      className="flex flex-col gap-3 rounded-xl border border-ops-border bg-ops-canvas p-3.5 dark:bg-ops-surface-muted"
      role="group"
    >
      <CreatorField
        error={isValid ? undefined : "Poné el precio de un boleto."}
        hint="Un boleto por persona y por visita."
        htmlFor={`${id}-price`}
        label="Precio del boleto"
      >
        <CreatorAffixInput
          aria-invalid={!isValid}
          autoFocus
          id={`${id}-price`}
          inputMode="decimal"
          min={0}
          onChange={(event) => setText(event.currentTarget.value)}
          onFocus={(event) => event.currentTarget.select()}
          onKeyDown={onKeyDown}
          prefix="$"
          step="any"
          type="number"
          value={text}
          wrapperClassName="sm:max-w-[220px]"
        />
      </CreatorField>
      <p aria-live="polite" className="text-[13.5px] text-ops-text-muted">
        {formatBudgetNumber(trips)} viajes en el mes × $ {formatBudgetDecimal(isValid ? price : 0)} ={" "}
        <strong className="font-semibold tabular-nums text-ops-text">$ {formatBudgetDecimal(isValid ? costOf(price) : 0)}</strong>. {note}
      </p>
      <div className="flex flex-wrap gap-2">
        <button className={`${creatorPrimaryButtonClass} max-sm:flex-1`} disabled={!isValid} onClick={apply} type="button">
          Cargar boletos
        </button>
        <button className={`${creatorOutlineButtonClass} max-sm:flex-1`} onClick={onCancel} type="button">
          Cancelar
        </button>
      </div>
    </div>
  );
};
