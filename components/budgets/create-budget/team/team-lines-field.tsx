"use client";

import { useRef } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Plus } from "lucide-react";

import { TeamLineCard } from "@/components/budgets/create-budget/team/team-line-card";
import { newTeamLine } from "@/components/budgets/create-budget/team/team-line-model";
import { listTeamLines, type TeamSource } from "@/lib/budget-team";
import { MAX_TEAM_LINES, type BudgetTeamLine } from "@/schemas/budget-lines";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Las líneas sumadas al equipo principal: otro rol, otra tarifa u otra
// frecuencia.
export const TeamLinesField = ({ source }: { source: TeamSource & { team?: BudgetTeamLine[] } }) => {
  const { control, getValues } = useFormContext<BudgetFormValues>();
  const { append, fields, remove } = useFieldArray({ control, name: "team" });
  const addRef = useRef<HTMLButtonElement>(null);
  const removeLine = (index: number) => {
    remove(index);
    addRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-2.5">
      {fields.length > 0 ? <h3 className="text-[13px] font-semibold text-ops-text">Otras tarifas y roles</h3> : null}
      {fields.map((field, index) => {
        // Al agregar, el valor observado puede llegar un render después.
        const value = source.team?.[index] ?? field;

        return (
          <TeamLineCard
            index={index}
            key={field.id}
            line={listTeamLines({ ...source, team: [value] })[1]}
            onRemove={() => removeLine(index)}
            value={value}
          />
        );
      })}
      {fields.length < MAX_TEAM_LINES ? (
        <button
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-ops-border text-[13.5px] font-semibold text-ops-bamboo-strong hover:bg-ops-bamboo-soft"
          onClick={() => append(newTeamLine(getValues()))}
          ref={addRef}
          type="button"
        >
          <Plus className="size-4" />
          Agregar otra tarifa o rol
        </button>
      ) : null}
      {fields.length === 0 ? (
        <p className="text-[12.5px] text-ops-text-muted">
          Para sumar otra empleada con otra hora, una supervisora o un vidriero que va una vez al mes.
        </p>
      ) : null}
    </div>
  );
};
