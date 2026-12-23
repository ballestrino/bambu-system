import { frequencyText } from "@/components/budgets/common/budget-lines-text";
import { listTeamLines, type TeamLine, type TeamSource } from "@/lib/budget-team";
import type { BudgetProductItem, BudgetTransportItem } from "@/schemas/budget-lines";

// Una línea de equipo, transporte o productos en una frase, con sus importes
// exactos: los de budget-lines-text.ts van en pesos enteros, y el modelo
// devuelve la lista entera con lo que leyó. Puro.
const decimal = new Intl.NumberFormat("es-UY", { maximumFractionDigits: 2 });

export const lineMoney = (amount: number) => `$ ${decimal.format(amount)}`;

export const productLineName = (item: Pick<BudgetProductItem, "name" | "presentation">) =>
  [item.name, item.presentation].filter(Boolean).join(" ");

// "Vidriero · 1 persona · 2 h por visita · $ 450 la hora nominal · 1 vez al mes"
export const describeTeamLine = (line: TeamLine) =>
  [
    line.role,
    `${line.people} ${line.people === 1 ? "persona" : "personas"}`,
    `${decimal.format(line.hoursPerVisit)} h por visita`,
    `${lineMoney(line.nominalHour)} la hora nominal`,
    line.isMain || line.hasOwnFrequency ? frequencyText(line.visits, line.visitType) : "igual frecuencia que el servicio",
  ].join(" · ");

// Las líneas sumadas, sin el equipo principal. Lee cualquier forma: una salida
// vieja no trae team.
export const addedTeamLines = (team: unknown, service: Omit<TeamSource, "team"> = {}) =>
  listTeamLines({ ...service, team }).filter((line) => !line.isMain);

export const describeAddedTeam = (team: unknown) => addedTeamLines(team).map(describeTeamLine);

// "+ Vidriero, 2 × Limpieza de altura", para el resumen del servicio; null sin líneas.
export const addedRolesText = (team: unknown) => {
  const lines = addedTeamLines(team);
  return lines.length
    ? `+ ${lines.map((line) => (line.people === 1 ? line.role : `${line.people} × ${line.role}`)).join(", ")}`
    : null;
};

export const describeTransportItem = (item: BudgetTransportItem) => `${item.name} · ${lineMoney(item.amount)}`;

// "2 × Lavandina 5 L · $ 154,92 c/u · paquete Oficina chica"
export const describeProductItem = (item: BudgetProductItem) =>
  [
    `${decimal.format(item.quantity)} × ${productLineName(item)}`,
    `${lineMoney(item.unit_price)} c/u`,
    ...(item.package_name ? [`paquete ${item.package_name}`] : []),
  ].join(" · ");
