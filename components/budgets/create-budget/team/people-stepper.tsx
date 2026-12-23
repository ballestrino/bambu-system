"use client";

import { Minus, Plus } from "lucide-react";

const stepperButton =
  "grid h-full w-11 shrink-0 place-items-center text-ops-text hover:bg-ops-surface-muted disabled:opacity-40";

type PeopleStepperProps = {
  addLabel: string;
  onChange: (value: number) => void;
  removeLabel: string;
  value: number;
};

export const PeopleStepper = ({ addLabel, onChange, removeLabel, value }: PeopleStepperProps) => (
  <div className="flex h-11 items-center overflow-hidden rounded-[10px] border border-ops-border bg-ops-surface">
    <button aria-label={removeLabel} className={stepperButton} disabled={value <= 1} onClick={() => onChange(Math.max(1, value - 1))} type="button">
      <Minus className="size-4" />
    </button>
    <span aria-live="polite" className="flex-1 text-center text-[15px] font-semibold tabular-nums text-ops-text">
      {value}
    </span>
    <button aria-label={addLabel} className={stepperButton} onClick={() => onChange(value + 1)} type="button">
      <Plus className="size-4" />
    </button>
  </div>
);
