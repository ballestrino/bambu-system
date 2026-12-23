import { describeProductItem, describeTeamLine, describeTransportItem, lineMoney } from "@/lib/agent/budget-line-texts";
import { productsCostOf, readProductItems, readTransportItems, transportCostOf } from "@/lib/budget-lines";
import { listTeamLines, readBudgetTeam, type TeamSource } from "@/lib/budget-team";

// El equipo, el transporte y los productos en el contexto del agente
// (formatBudgetForAI), con las líneas enteras: para cambiar una, el modelo
// manda la lista completa. Puro.
export type BudgetLinesSource = TeamSource & {
  transport_items?: unknown;
  transportation_cost?: unknown;
  product_items?: unknown;
  products_price?: unknown;
};

const bullets = (lines: string[]) => lines.map((line) => `\n     - ${line}`).join("");

export const formatTeamForAI = (source: BudgetLinesSource) =>
  source.hours_per_visit === undefined
    ? ""
    : `\n   Equipo:${bullets(listTeamLines({ ...source, team: readBudgetTeam(source.team) }).map(describeTeamLine))}`;

const cost = (total: number, lines: string[] | null) =>
  lines ? `${lineMoney(total)} en líneas${bullets(lines)}` : `${lineMoney(total)} en un solo monto`;

export const formatLineCostsForAI = (source: BudgetLinesSource) => {
  const transport = readTransportItems(source.transport_items);
  const products = readProductItems(source.product_items);
  return [
    `   Transporte del mes: ${cost(transportCostOf(source), transport?.map(describeTransportItem) ?? null)}`,
    `   Productos del mes (costo sin IVA): ${cost(
      productsCostOf(source),
      products?.map((item) => `${describeProductItem(item)}${item.product_id ? ` · product_id ${item.product_id}` : ""}`) ?? null
    )}`,
  ].join("\n");
};
