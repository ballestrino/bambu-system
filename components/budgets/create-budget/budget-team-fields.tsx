"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";
import { CalendarDays, Clock3 } from "lucide-react";

import { NominalHourSelector } from "@/components/budgets/common/NominalHourSelector";
import { formatBudgetNumber } from "@/components/budgets/create-budget/budget-summary-model";
import { CreatorAffixInput, CreatorField, CreatorSegmented } from "@/components/budgets/create-budget/creator-ui";
import { PeopleStepper } from "@/components/budgets/create-budget/team/people-stepper";
import { FREQUENCIES, teamNumberError, VISIT_SUFFIX } from "@/components/budgets/create-budget/team/team-line-model";
import { TeamLinesField } from "@/components/budgets/create-budget/team/team-lines-field";
import { FormField } from "@/components/ui/form";
import { listTeamLines, teamMonthlyHours, teamPeople } from "@/lib/budget-team";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

export const BudgetTeamFields = () => {
  const { control, formState, register, setValue } = useFormContext<BudgetFormValues>();
  const [visit_type, visits, hours_per_visit, employees, nominal_hour, team] = useWatch({
    control,
    name: ["visit_type", "visits", "hours_per_visit", "employees", "nominal_hour", "team"],
  });
  const source = { employees, hours_per_visit, nominal_hour, team, visit_type, visits };
  const [main] = listTeamLines(source);
  const totalPeople = teamPeople(source);
  const visitsError = teamNumberError(formState.errors.visits);
  const hoursError = teamNumberError(formState.errors.hours_per_visit);

  return (
    <div className="@container/team flex flex-col gap-4">
      <CreatorField label="Frecuencia">
        <Controller
          control={control}
          name="visit_type"
          render={({ field }) => (
            <CreatorSegmented label="Frecuencia" onChange={field.onChange} options={FREQUENCIES} value={field.value} />
          )}
        />
      </CreatorField>
      <div className="grid items-end gap-4 sm:grid-cols-2 @2xl/team:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.5fr)]">
        <CreatorField error={visitsError} htmlFor="budget-visits" label="Visitas">
          <CreatorAffixInput
            aria-invalid={Boolean(visitsError)}
            id="budget-visits"
            inputMode="decimal"
            min={0}
            suffix={VISIT_SUFFIX[visit_type ?? "week"]}
            type="number"
            {...register("visits", { valueAsNumber: true })}
          />
        </CreatorField>
        <CreatorField error={hoursError} htmlFor="budget-hours" label="Horas por visita">
          <CreatorAffixInput
            aria-invalid={Boolean(hoursError)}
            id="budget-hours"
            inputMode="decimal"
            min={0}
            step="0.5"
            suffix="hs"
            type="number"
            {...register("hours_per_visit", { valueAsNumber: true })}
          />
        </CreatorField>
        <CreatorField label="Empleados">
          <PeopleStepper
            addLabel="Sumar un empleado"
            onChange={(value) => setValue("employees", value, { shouldDirty: true, shouldValidate: true })}
            removeLabel="Quitar un empleado"
            value={main.people}
          />
        </CreatorField>
        <FormField
          control={control}
          name="nominal_hour"
          render={({ field, fieldState }) => (
            <NominalHourSelector
              error={fieldState.error?.message}
              label="Hora nominal"
              onChange={field.onChange}
              value={field.value}
            />
          )}
        />
      </div>
      <TeamLinesField source={source} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-ops-canvas px-3.5 py-3 text-[13.5px] text-ops-text-muted dark:bg-ops-surface-muted">
        <span className="inline-flex items-center gap-2">
          <CalendarDays className="size-4" />
          {visit_type === "week" ? "≈ " : ""}
          {formatBudgetNumber(main.effectiveVisits)} visitas en el mes
        </span>
        <span className="inline-flex items-center gap-2">
          <Clock3 className="size-4" />
          <strong className="font-semibold tabular-nums text-ops-text">{formatBudgetNumber(teamMonthlyHours(source))} hs</strong>
          en el mes entre {totalPeople} {totalPeople === 1 ? "persona" : "personas"}
        </span>
      </div>
    </div>
  );
};
