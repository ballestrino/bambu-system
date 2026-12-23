"use client";

import { useId, useState } from "react";
import { Trash2 } from "lucide-react";

import { CreatorAffixInput, creatorInputClass } from "@/components/budgets/create-budget/creator-ui";
import { cn } from "@/lib/utils";
import type { BudgetTransportItem } from "@/schemas/budget-lines";

type BudgetTransportRowProps = {
  autoFocus: boolean;
  error?: string;
  item: BudgetTransportItem;
  onChange: (patch: Partial<BudgetTransportItem>) => void;
  onRemove: () => void;
  position: number;
};

export const BudgetTransportRow = ({ autoFocus, error, item, onChange, onRemove, position }: BudgetTransportRowProps) => {
  const id = useId();
  // Lo que se escribe, mientras se escribe: vaciar el monto vale 0 sin que
  // aparezca un 0 delante del cursor.
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2 max-sm:rounded-xl max-sm:bg-ops-canvas max-sm:p-2.5 dark:max-sm:bg-ops-surface-muted">
        <label className="sr-only" htmlFor={`${id}-name`}>
          Nombre del transporte {position}
        </label>
        <input
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={Boolean(error)}
          autoFocus={autoFocus}
          className={cn(creatorInputClass, "flex-[1_1_200px]")}
          id={`${id}-name`}
          maxLength={80}
          onChange={(event) => onChange({ name: event.currentTarget.value })}
          placeholder="Ej: traslado de productos"
          value={item.name}
        />
        <label className="sr-only" htmlFor={`${id}-amount`}>
          Monto del transporte {position}
        </label>
        <CreatorAffixInput
          id={`${id}-amount`}
          inputMode="decimal"
          min={0}
          onBlur={() => setDraft(null)}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            onChange({ amount: Number(event.currentTarget.value) || 0 });
          }}
          onFocus={(event) => event.currentTarget.select()}
          prefix="$"
          step="any"
          type="number"
          value={draft ?? String(item.amount)}
          wrapperClassName="min-w-[120px] flex-[1_1_150px] sm:flex-[0_1_170px]"
        />
        <button
          aria-label={`Quitar el transporte ${position}`}
          className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-ops-border bg-ops-surface text-ops-text-muted hover:bg-ops-surface-muted hover:text-ops-text"
          onClick={onRemove}
          type="button"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      {error ? (
        <p className="text-[12.5px] text-red-700 dark:text-red-300" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
};
