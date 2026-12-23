"use client";

import { useRef } from "react";
import { useFormContext } from "react-hook-form";
import { Clock3, Trash2 } from "lucide-react";

import { NominalConverterButton } from "@/components/budgets/common/nominal-converter-button";
import { formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { CreatorAffixInput, CreatorField, creatorInputClass } from "@/components/budgets/create-budget/creator-ui";
import { PeopleStepper } from "@/components/budgets/create-budget/team/people-stepper";
import { TeamLineFrequency } from "@/components/budgets/create-budget/team/team-line-frequency";
import { ROLE_SUGGESTIONS, teamNumberError } from "@/components/budgets/create-budget/team/team-line-model";
import type { TeamLine } from "@/lib/budget-team";
import type { BudgetTeamLine } from "@/schemas/budget-lines";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

type TeamLineCardProps = {
  index: number;
  line: TeamLine;
  onRemove: () => void;
  value: BudgetTeamLine;
};

export const TeamLineCard = ({ index, line, onRemove, value }: TeamLineCardProps) => {
  const { formState, register, setValue } = useFormContext<BudgetFormValues>();
  const cardRef = useRef<HTMLDivElement>(null);
  const errors = formState.errors.team?.[index];
  const hoursError = teamNumberError(errors?.hours_per_visit);
  const nominalError = teamNumberError(errors?.nominal_hour);
  const id = `team-${index}`;
  const role = value.role?.trim() ?? "";
  const name = role || `la línea ${index + 1}`;
  const pickRole = (suggestion: string) => {
    setValue(`team.${index}.role`, suggestion, { shouldDirty: true, shouldValidate: true });
    // Las sugerencias se van al elegir: el foco queda en la línea.
    cardRef.current?.focus();
  };

  return (
    <div
      aria-label={role || `Línea ${index + 1}`}
      className="flex flex-col gap-3.5 rounded-xl border border-ops-border bg-ops-canvas p-3 outline-none sm:p-3.5 dark:bg-ops-surface-muted"
      ref={cardRef}
      role="group"
      tabIndex={-1}
    >
      <CreatorField error={errors?.role?.message} htmlFor={`${id}-role`} label="Rol">
        <div className="flex gap-2">
          <input
            aria-invalid={Boolean(errors?.role)}
            autoComplete="off"
            className={creatorInputClass}
            id={`${id}-role`}
            maxLength={60}
            placeholder="Ej: Vidriero"
            {...register(`team.${index}.role`)}
          />
          <button
            aria-label={`Quitar ${name}`}
            className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-ops-border bg-ops-surface text-ops-text-muted hover:bg-ops-surface-muted hover:text-ops-text"
            onClick={onRemove}
            type="button"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
        {role ? null : (
          <div aria-label="Roles sugeridos" className="flex flex-wrap gap-1.5" role="group">
            {ROLE_SUGGESTIONS.map((suggestion) => (
              <button
                className="h-11 rounded-full border border-ops-border bg-ops-surface px-3.5 text-[13px] font-semibold text-ops-text hover:bg-ops-bamboo-soft hover:text-ops-bamboo-strong"
                key={suggestion}
                onClick={() => pickRole(suggestion)}
                type="button"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </CreatorField>
      <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3">
        <CreatorField error={errors?.employees?.message} label="Personas">
          <PeopleStepper
            addLabel={`Sumar una persona a ${name}`}
            onChange={(people) => setValue(`team.${index}.employees`, people, { shouldDirty: true, shouldValidate: true })}
            removeLabel={`Quitar una persona de ${name}`}
            value={line.people}
          />
        </CreatorField>
        <CreatorField error={hoursError} htmlFor={`${id}-hours`} label="Horas por visita">
          <CreatorAffixInput
            aria-invalid={Boolean(hoursError)}
            id={`${id}-hours`}
            inputMode="decimal"
            min={0}
            step="0.5"
            suffix="hs"
            type="number"
            {...register(`team.${index}.hours_per_visit`, { valueAsNumber: true })}
          />
        </CreatorField>
        <CreatorField className="max-sm:col-span-2" error={nominalError} htmlFor={`${id}-nominal`} label="Hora nominal">
          <div className="flex gap-2">
            <CreatorAffixInput
              aria-invalid={Boolean(nominalError)}
              id={`${id}-nominal`}
              inputMode="decimal"
              min={0}
              prefix="$"
              step="0.01"
              type="number"
              wrapperClassName="flex-1"
              {...register(`team.${index}.nominal_hour`, { valueAsNumber: true })}
            />
            <NominalConverterButton
              label={`Hora nominal de ${name}`}
              onApply={(nominal) => setValue(`team.${index}.nominal_hour`, nominal, { shouldDirty: true, shouldValidate: true })}
              value={line.nominalHour}
            />
          </div>
        </CreatorField>
      </div>
      <TeamLineFrequency index={index} name={name} visitType={value.visit_type ?? null} />
      <p className="inline-flex items-center gap-2 text-[13px] text-ops-text-muted">
        <Clock3 className="size-4 shrink-0" />
        <span>
          Suma <strong className="font-semibold tabular-nums text-ops-text">{formatBudgetNumber(line.monthlyHours)} hs</strong> en el mes
        </span>
      </p>
    </div>
  );
};
