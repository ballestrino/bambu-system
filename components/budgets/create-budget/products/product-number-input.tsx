"use client";

import { useState, type ComponentProps } from "react";

import { CreatorAffixInput } from "@/components/budgets/create-budget/creator-ui";

type ProductNumberInputProps = Omit<ComponentProps<typeof CreatorAffixInput>, "onBlur" | "onChange" | "onFocus" | "type" | "value"> & {
  onChange: (value: number) => void;
  value: number;
};

// Un número que se aplica mientras se escribe. Vacío vale 0 y al salir se ve el
// 0: el formulario nunca guarda NaN.
export const ProductNumberInput = ({ onChange, value, ...props }: ProductNumberInputProps) => {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <CreatorAffixInput
      inputMode="decimal"
      min={0}
      step="any"
      {...props}
      onBlur={() => setDraft(null)}
      onChange={(event) => {
        const { validity, value: text } = event.currentTarget;
        setDraft(text);
        // A medio escribir ("1," o "-") el navegador da vacío: espera al resto.
        if (!validity.badInput) onChange(Number(text) || 0);
      }}
      onFocus={(event) => event.currentTarget.select()}
      type="number"
      value={draft ?? String(Number(value) || 0)}
    />
  );
};
