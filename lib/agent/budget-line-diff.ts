import { describeAddedTeam, describeProductItem, describeTransportItem, lineMoney } from "@/lib/agent/budget-line-texts";
import type { ProposalChange } from "@/lib/agent/proposals";
import { productsCostOf, readProductItems, readTransportItems, transportCostOf } from "@/lib/budget-lines";
import { readBudgetTeam } from "@/lib/budget-team";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Qué líneas cambian entre dos versiones de un presupuesto, para las tarjetas:
// solo las distintas, antes y después, una por renglón. Puro.
type LineValues = Partial<Pick<BudgetFormValues, "team" | "transport_items" | "product_items" | "transportation_cost" | "products_price">>;
type Line = { key: string; text: string };

export const LINE_FIELDS = ["team", "transport_items", "product_items"] as const;

export type LineField = (typeof LINE_FIELDS)[number];

export const isLineField = (field: string): field is LineField => (LINE_FIELDS as readonly string[]).includes(field);

const LABELS: Record<LineField, string> = {
  team: "Otras líneas del equipo",
  transport_items: "Transporte",
  product_items: "Productos",
};

const EMPTY: Record<LineField, string> = {
  team: "sin otras líneas",
  transport_items: "sin transporte",
  product_items: "sin productos",
};

const toLine = (item: unknown, text: string): Line => ({ key: JSON.stringify(item), text });

// Sin lista, el monto suelto cuenta como un renglón.
const looseLine = (cost: number): Line[] => (cost > 0 ? [toLine(cost, `${lineMoney(cost)} en un solo monto`)] : []);

const linesOf = (field: LineField, values: LineValues): Line[] => {
  if (field === "team") {
    const team = readBudgetTeam(values.team);
    const texts = describeAddedTeam(team);
    return team.map((line, index) => toLine(line, texts[index]));
  }
  if (field === "transport_items") {
    const items = readTransportItems(values.transport_items);
    return items ? items.map((item) => toLine(item, describeTransportItem(item))) : looseLine(transportCostOf(values));
  }
  const items = readProductItems(values.product_items);
  // El vínculo con el catálogo no se ve en la línea: no cuenta como cambio.
  return items
    ? items.map((item) => toLine({ ...item, product_id: null }, describeProductItem(item)))
    : looseLine(productsCostOf(values));
};

// Las de a que no están en b, contando las repetidas.
const missingFrom = (a: Line[], b: Line[]) => {
  const left = b.map((line) => line.key);
  return a.filter((line) => {
    const index = left.indexOf(line.key);
    if (index < 0) return true;
    left.splice(index, 1);
    return false;
  });
};

const texts = (lines: Line[]) => lines.map((line) => line.text).join("\n");

export const isSameTeam = (a: unknown, b: unknown) => {
  const [left, right] = [linesOf("team", { team: readBudgetTeam(a) }), linesOf("team", { team: readBudgetTeam(b) })];
  return left.length === right.length && !missingFrom(left, right).length;
};

// null: el campo no cambió, o el transporte o los productos son un monto suelto
// en los dos lados (ese cambio lo cuenta el número).
export const describeLineChange = (field: LineField, before: LineValues, after: LineValues): ProposalChange | null => {
  if (field !== "team" && !Array.isArray(before[field]) && !Array.isArray(after[field])) return null;
  const [was, now] = [linesOf(field, before), linesOf(field, after)];
  const [removed, added] = [missingFrom(was, now), missingFrom(now, was)];
  if (!removed.length && !added.length) return null;
  const same = now.length - added.length;
  const kept = same > 0 ? `${same} ${same === 1 ? "línea igual" : "líneas iguales"}` : null;
  return {
    field,
    label: LABELS[field],
    before: removed.length ? texts(removed) : was.length ? "—" : EMPTY[field],
    after: [added.length ? texts(added) : now.length ? "se quita" : EMPTY[field], kept].filter(Boolean).join("\n"),
  };
};

export const describeLineChanges = (before: LineValues, after: LineValues): ProposalChange[] =>
  LINE_FIELDS.flatMap((field) => describeLineChange(field, before, after) ?? []);
