"use client";

import { BudgetDetails } from "@/components/budgets/budget-details/BudgetDetails";
import { jobBudgetLines, mapSnapshotOptionToBudgetValues } from "@/components/ops/jobs/job-budget-lines";
import { formatDate, formatDateTime } from "@/components/ops/utils";
import {
  formatJobBudgetPrice,
  getJobBudgetTaxModeLabel,
} from "@/lib/ops/job-budget-pricing";

const SummaryItem = ({
  className,
  label,
  value,
}: {
  className?: string;
  label: string;
  value: string;
}) => (
  <div className={className ?? "rounded-xl border border-black/5 bg-white p-3 text-sm dark:bg-background/70"}>
    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
    <p className="mt-1 break-words whitespace-pre-line font-medium text-[#18251D] dark:text-[#F0F3E8]">{value || "-"}</p>
  </div>
);

export const JobBudgetDetailSheet = ({
  budgetIncludesIva,
  imageDate,
  job,
  servicePrice,
  snapshotBudget,
  snapshotOption,
  teamAndHours,
}: {
  budgetIncludesIva: boolean;
  imageDate: string;
  job: {
    archivedAt: Date | null;
    operationalNotes?: string | null;
    serviceAddress?: string | null;
    serviceLocation?: string | null;
    sourceBudget?: { name: string; slug: string } | null;
    createdAt: Date;
    updatedAt: Date;
  };
  servicePrice: number | null;
  snapshotBudget: Record<string, unknown> | null;
  snapshotOption: Record<string, unknown> | null;
  teamAndHours: string;
}) => (
  <div className="mt-6 grid gap-4 pb-6">
    <div className="grid gap-3 sm:grid-cols-2">
      <SummaryItem label="Direccion" value={job.serviceAddress || "Sin direccion"} />
      <SummaryItem label="Referencia" value={job.serviceLocation || "Sin referencia"} />
    </div>

    <div className="rounded-xl border border-black/5 bg-white p-4 dark:bg-background/70">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Notas operativas
      </p>
      <p className="mt-2 text-sm font-medium text-[#18251D] dark:text-[#F0F3E8]">
        {job.operationalNotes || "Sin notas"}
      </p>
    </div>

    <div className="rounded-xl border border-[#C58A2A]/20 bg-[#FFF8EA] p-4 text-sm dark:bg-[#C58A2A]/10">
      <div className="space-y-1 border-b border-[#C58A2A]/15 pb-3">
        <p className="text-xs font-medium uppercase tracking-wide text-[#8D6420] dark:text-[#F5D28C]">
          Presupuesto vinculado
        </p>
        <p className="text-base font-semibold text-[#18251D] dark:text-[#F0F3E8]">
          {job.sourceBudget?.name || snapshotBudget?.name?.toString() || "Sin vinculo"}
        </p>
        <p className="text-sm text-muted-foreground">
          {(job.sourceBudget?.slug || snapshotBudget?.slug?.toString() || "Sin slug")} · {imageDate}
        </p>
      </div>

      <div className="mt-3 space-y-3">
        <SummaryItem
          className="rounded-xl border border-[#C58A2A]/15 bg-white/85 p-3 text-sm dark:bg-background/60"
          label="Precio del servicio"
          value={formatJobBudgetPrice(servicePrice)}
        />
        <SummaryItem
          className="rounded-xl border border-[#C58A2A]/15 bg-white/85 p-3 text-sm dark:bg-background/60"
          label="Modo IVA"
          value={getJobBudgetTaxModeLabel(budgetIncludesIva)}
        />
        <SummaryItem className="rounded-xl border border-[#C58A2A]/15 bg-white/85 p-3 text-sm dark:bg-background/60" label="Horas y equipo" value={teamAndHours} />
        {(snapshotOption ? jobBudgetLines(snapshotOption) : []).map((item) => (
          <SummaryItem
            className="rounded-xl border border-[#C58A2A]/15 bg-white/85 p-3 text-sm dark:bg-background/60"
            key={item.label}
            label={item.label}
            value={item.value}
          />
        ))}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <SummaryItem className="rounded-xl border border-[#C58A2A]/15 bg-white/85 p-3 text-sm dark:bg-background/60" label="Creado" value={formatDateTime(job.createdAt)} />
        <SummaryItem className="rounded-xl border border-[#C58A2A]/15 bg-white/85 p-3 text-sm dark:bg-background/60" label="Actualizado" value={formatDateTime(job.updatedAt)} />
        <SummaryItem className="rounded-xl border border-[#C58A2A]/15 bg-white/85 p-3 text-sm dark:bg-background/60" label="Archivado" value={formatDate(job.archivedAt)} />
      </div>
    </div>

    {snapshotOption ? (
      <BudgetDetails
        option={mapSnapshotOptionToBudgetValues(snapshotOption)}
        title="Detalle de la opción vinculada"
      />
    ) : (
      <div className="rounded-xl border border-dashed border-black/10 bg-white p-4 text-sm text-muted-foreground dark:bg-background/70">
        Este trabajo solo conserva la referencia del presupuesto base. No hay una opción vinculada con desglose financiero completo.
      </div>
    )}
  </div>
);
