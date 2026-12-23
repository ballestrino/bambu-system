import Link from "next/link";

import { dailyShortcuts, homeSections, type HomeShortcut } from "@/components/home/home-shortcuts";
import { OpsPageHeader, OpsPageShell } from "@/components/ops/shared/ops-page-shell";
import { opsSurface } from "@/components/ops/shared/ops-theme";
import { WebFormsNavBadge } from "@/components/web-forms/web-forms-nav-badge";
import { formatScheduleLongDay } from "@/lib/ops/schedule-format";
import { cn } from "@/lib/utils";

const cardClass = cn(
  opsSurface.panel,
  "relative flex text-ops-text transition-colors hover:border-ops-bamboo/50 hover:bg-ops-bamboo-soft focus-visible:ring-2 focus-visible:ring-ops-bamboo focus-visible:outline-none"
);

function DailyCard({ shortcut }: { shortcut: HomeShortcut }) {
  return (
    <Link href={shortcut.url} className={cn(cardClass, "h-full min-h-28 flex-col justify-between gap-3 p-4")}>
      <span
        aria-hidden
        className="flex size-10 items-center justify-center rounded-[var(--ops-radius-control)] bg-ops-bamboo-soft text-ops-bamboo-strong"
      >
        <shortcut.icon className="size-5" />
      </span>
      <span className="text-sm font-semibold sm:text-base">{shortcut.title}</span>
      {shortcut.badge === "webForms" && <WebFormsNavBadge className="absolute top-4 right-4" />}
    </Link>
  );
}

function SectionCard({ shortcut }: { shortcut: HomeShortcut }) {
  return (
    <Link href={shortcut.url} className={cn(cardClass, "h-full min-h-12 items-center gap-3 px-3 py-2.5")}>
      <shortcut.icon className="size-[18px] shrink-0 text-ops-bamboo-strong" aria-hidden />
      <span className="min-w-0 text-sm font-medium">{shortcut.title}</span>
      {shortcut.badge === "webForms" && <WebFormsNavBadge />}
    </Link>
  );
}

// El inicio de "/" para un admin (feature 87). El alto mínimo descuenta la
// barra de arriba (h-20 en Nav) y los tabs de la app instalada.
export function AdminHome({ name }: { name?: string | null }) {
  const firstName = name?.trim().split(/\s+/)[0];

  return (
    <main
      className={cn(
        "flex min-h-[calc(100dvh-5rem-var(--bottom-tabs-space))] w-full flex-col items-center px-4 pt-6 md:pt-8",
        opsSurface.shell
      )}
    >
      <OpsPageShell>
        <OpsPageHeader
          title={firstName ? `Hola, ${firstName}` : "Hola"}
          description={formatScheduleLongDay(new Date())}
        />

        <section aria-label="Todos los días">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {dailyShortcuts.map((shortcut) => (
              <li key={shortcut.url}>
                <DailyCard shortcut={shortcut} />
              </li>
            ))}
          </ul>
        </section>

        {homeSections.map((group) => (
          <section key={group.label} aria-label={group.label}>
            <h2 className="mb-2 text-[11px] font-semibold tracking-wider text-ops-text-muted uppercase">
              {group.label}
            </h2>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {group.items.map((shortcut) => (
                <li key={shortcut.url}>
                  <SectionCard shortcut={shortcut} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </OpsPageShell>
    </main>
  );
}
