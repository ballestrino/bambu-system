"use client";

import { useFormContext } from "react-hook-form";

import { CreatorAffixInput, CreatorField, CreatorSegmented } from "@/components/budgets/create-budget/creator-ui";
import { FREQUENCIES, teamNumberError, VISIT_SUFFIX, withOwnFrequency } from "@/components/budgets/create-budget/team/team-line-model";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

type FrequencyMode = "own" | "service";

type TeamLineFrequencyProps = {
  index: number;
  name: string;
  visitType: BudgetFormValues["visit_type"] | null;
};

const MODES: { label: string; value: FrequencyMode }[] = [
  { label: "Igual al servicio", value: "service" },
  { label: "Otra", value: "own" },
];

// Cada cuánto va la línea: las mismas veces que el servicio o las suyas.
export const TeamLineFrequency = ({ index, name, visitType }: TeamLineFrequencyProps) => {
  const { formState, getValues, register, setValue } = useFormContext<BudgetFormValues>();
  const mode: FrequencyMode = visitType ? "own" : "service";
  const visitsError = teamNumberError(formState.errors.team?.[index]?.visits);
  const visitsId = `team-${index}-visits`;
  const changeMode = (next: FrequencyMode) => {
    if (next === mode) return;
    setValue(`team.${index}`, withOwnFrequency(getValues(`team.${index}`), next === "own"), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  return (
    <div className="flex flex-wrap items-start gap-3">
      <CreatorField label="Cada cuánto va">
        <CreatorSegmented label={`Cada cuánto va ${name}`} onChange={changeMode} options={MODES} value={mode} />
      </CreatorField>
      {visitType ? (
        <>
          <CreatorField label="Frecuencia">
            <CreatorSegmented
              label={`Frecuencia de ${name}`}
              onChange={(next) => setValue(`team.${index}.visit_type`, next, { shouldDirty: true, shouldValidate: true })}
              options={FREQUENCIES}
              value={visitType}
            />
          </CreatorField>
          <CreatorField className="w-full sm:w-[170px]" error={visitsError} htmlFor={visitsId} label="Visitas">
            <CreatorAffixInput
              aria-invalid={Boolean(visitsError)}
              id={visitsId}
              inputMode="decimal"
              min={0}
              suffix={VISIT_SUFFIX[visitType]}
              type="number"
              {...register(`team.${index}.visits`, { valueAsNumber: true })}
            />
          </CreatorField>
        </>
      ) : null}
    </div>
  );
};
