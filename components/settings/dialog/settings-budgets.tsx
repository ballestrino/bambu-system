"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { readBudgetCostSettings, updateBudgetCostSettings } from "@/actions/budgets/budget-cost-settings";
import { CreatorAffixInput, creatorPrimaryButtonClass } from "@/components/budgets/create-budget/creator-ui";
import { Skeleton } from "@/components/ui/skeleton";
import type { BudgetCostSettingsValues } from "@/schemas/BudgetSchema";

const QUERY_KEY = ["budget-cost-settings"] as const;

const FIELDS = [
  {
    key: "nominalHour",
    label: "Hora nominal",
    hint: "La de los recibos (Grupo 19, subgrupo 7). Actualizala en enero y julio, cuando ajusta el Consejo de Salarios.",
    prefix: "$",
    suffix: "por hora",
  },
  {
    key: "leavePercent",
    label: "Licencia",
    hint: "20 días pagos sin trabajar y la suplente que los cubre, en % de la mano de obra.",
    prefix: undefined,
    suffix: "%",
  },
  {
    key: "overheadPerHour",
    label: "Gastos generales",
    hint: "Contador, Biller, supervisión, deudas del BPS y otros fijos, repartidos por hora de servicio.",
    prefix: "$",
    suffix: "por hora",
  },
] as const;

// El aviso de margen bajo, por el margen sobre precio (ganancia ÷ precio sin IVA).
const MARGIN_FIELDS = [
  { key: "marginLowPercent", label: "Margen bajo (amarillo)", hint: "Avisa por debajo de este margen sobre precio.", prefix: undefined, suffix: "%" },
  { key: "marginVeryLowPercent", label: "Margen muy bajo (naranja)", hint: "Por debajo de este, el aviso pasa a naranja.", prefix: undefined, suffix: "%" },
  { key: "marginCriticalPercent", label: "Margen crítico (rojo)", hint: "Por debajo de este, rojo. Ningún nivel impide guardar ni publicar.", prefix: undefined, suffix: "%" },
] as const;

const ALL_FIELDS = [...FIELDS, ...MARGIN_FIELDS];

type Draft = Record<keyof BudgetCostSettingsValues, string>;

const toDraft = (settings: BudgetCostSettingsValues): Draft => ({
  nominalHour: String(settings.nominalHour),
  leavePercent: String(settings.leavePercent),
  overheadPerHour: String(settings.overheadPerHour),
  marginLowPercent: String(settings.marginLowPercent),
  marginVeryLowPercent: String(settings.marginVeryLowPercent),
  marginCriticalPercent: String(settings.marginCriticalPercent),
});

type Field = (typeof ALL_FIELDS)[number];

const SettingsBudgetsForm = ({ settings }: { settings: BudgetCostSettingsValues }) => {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const save = useMutation({
    mutationFn: async (values: Draft) => {
      const result = await updateBudgetCostSettings(values);
      if ("error" in result && result.error) throw new Error(result.error);
      return result.settings;
    },
    onSuccess: (saved) => {
      if (saved) queryClient.setQueryData(QUERY_KEY, saved);
      toast.success("Guardado. Los presupuestos nuevos arrancan con estos valores.");
    },
    onError: (error) => toast.error(error.message),
  });
  const changed = ALL_FIELDS.some((field) => Number(draft[field.key]) !== settings[field.key]);

  const renderField = (field: Field) => (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ops-border py-4" key={field.key}>
      <div className="min-w-0 max-w-[420px] space-y-0.5">
        <label className="text-sm font-medium" htmlFor={`budget-setting-${field.key}`}>{field.label}</label>
        <p className="text-[13px] text-ops-text-muted">{field.hint}</p>
      </div>
      <CreatorAffixInput
        id={`budget-setting-${field.key}`}
        inputMode="decimal"
        min={0}
        onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))}
        prefix={field.prefix}
        step="0.01"
        suffix={field.suffix}
        type="number"
        value={draft[field.key]}
        wrapperClassName="w-[180px]"
      />
    </div>
  );

  return (
    <form
      className="flex flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(draft);
      }}
    >
      {FIELDS.map(renderField)}
      <p className="pt-6 text-sm font-medium">Aviso de margen bajo</p>
      <p className="text-[13px] text-ops-text-muted">Se mide con el margen sobre precio: ganancia ÷ precio sin IVA.</p>
      {MARGIN_FIELDS.map(renderField)}
      <p className="pt-4 text-[13px] text-ops-text-muted">
        Se usan en los presupuestos nuevos, en el aviso de &quot;bajo el costo real&quot; del Generador y en la etiqueta &quot;Bajo costo&quot;
        de los oficiales. Los presupuestos guardados no cambian.
      </p>
      <button className={`${creatorPrimaryButtonClass} mt-4 w-fit`} disabled={!changed || save.isPending} type="submit">
        {save.isPending ? "Guardando..." : "Guardar"}
      </button>
    </form>
  );
};

// Configuración → Presupuestos: los valores con que arranca un presupuesto nuevo.
export function SettingsBudgets() {
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const result = await readBudgetCostSettings();
      if ("error" in result && result.error) throw new Error(result.error);
      return result.settings as BudgetCostSettingsValues;
    },
  });

  if (query.isLoading) return <Skeleton className="h-64 w-full rounded-xl" aria-label="Cargando la configuración" />;
  if (query.error || !query.data) {
    return <p className="text-sm text-ops-text-muted">{query.error?.message ?? "No se pudo leer la configuración."}</p>;
  }
  return <SettingsBudgetsForm key={JSON.stringify(query.data)} settings={query.data} />;
}
