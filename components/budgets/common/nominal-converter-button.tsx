"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { Calculator } from "lucide-react";

import { readNumberPreference, saveNumberPreference } from "@/components/budgets/common/number-preference";
import { formatBudgetDecimal } from "@/components/budgets/create-budget/budget-summary-model";
import { CreatorAffixInput, CreatorField, creatorPrimaryButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DEFAULT_PERSONAL_PERCENT, nominalFromTakeHome, takeHomeFromNominal } from "@/lib/nominal-rate";

type NominalConverterButtonProps = {
  // De quién es la hora: "Hora nominal de Vidriero".
  label: string;
  onApply: (nominal: number) => void;
  value: number;
};

const toNumber = (text: string) => (text.trim() === "" ? NaN : Number(text));

// Al abrir arranca con lo que da en mano la hora que ya está cargada.
const Converter = ({ label, onApply, value }: NominalConverterButtonProps) => {
  const id = useId();
  const [percent, setPercent] = useState(() => String(readNumberPreference("personalPercent", DEFAULT_PERSONAL_PERCENT)));
  const [takeHome, setTakeHome] = useState(() => String(takeHomeFromNominal(value, Number(percent)) ?? ""));
  const nominal = nominalFromTakeHome(toNumber(takeHome), toNumber(percent));

  const apply = () => {
    if (nominal === null) return;
    saveNumberPreference("personalPercent", Number(percent));
    onApply(nominal);
  };
  // Enter usa la hora calculada, no guarda el presupuesto.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    event.stopPropagation();
    apply();
  };

  return (
    <div className="flex flex-col gap-3" onKeyDown={onKeyDown}>
      <p className="text-sm font-semibold text-ops-text">{label}</p>
      <div className="grid grid-cols-2 items-start gap-3">
        <CreatorField htmlFor={`${id}-take-home`} label="En mano">
          <CreatorAffixInput
            id={`${id}-take-home`}
            inputMode="decimal"
            min={0}
            onChange={(event) => setTakeHome(event.currentTarget.value)}
            onFocus={(event) => event.currentTarget.select()}
            prefix="$"
            step="any"
            type="number"
            value={takeHome}
          />
        </CreatorField>
        <CreatorField htmlFor={`${id}-percent`} label="Aportes">
          <CreatorAffixInput
            id={`${id}-percent`}
            inputMode="decimal"
            max={99}
            min={0}
            onChange={(event) => setPercent(event.currentTarget.value)}
            onFocus={(event) => event.currentTarget.select()}
            step="any"
            suffix="%"
            type="number"
            value={percent}
          />
        </CreatorField>
      </div>
      <p aria-live="polite" className="flex items-baseline justify-between gap-3 text-[13.5px] text-ops-text-muted">
        Hora nominal
        <strong className="text-lg font-semibold tabular-nums text-ops-text">
          {nominal === null ? "—" : `$ ${formatBudgetDecimal(nominal)}`}
        </strong>
      </p>
      <button className={creatorPrimaryButtonClass} disabled={nominal === null} onClick={apply} type="button">
        Usar esta hora
      </button>
    </div>
  );
};

// El conversor de en mano a nominal al lado de cada hora nominal.
export const NominalConverterButton = ({ label, onApply, value }: NominalConverterButtonProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <button
          aria-label={`Calcular desde lo que cobra en mano: ${label}`}
          className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-ops-border bg-ops-surface text-ops-bamboo-strong hover:bg-ops-surface-muted"
          title="Calcular desde en mano"
          type="button"
        >
          <Calculator className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(20rem,calc(100vw-2rem))] border-ops-border bg-ops-surface" collisionPadding={16}>
        <Converter
          label={label}
          onApply={(nominal) => {
            onApply(nominal);
            setOpen(false);
          }}
          value={value}
        />
      </PopoverContent>
    </Popover>
  );
};
