import { formatMoney } from "@/components/agent/format";
import { productLineName } from "@/lib/agent/budget-line-texts";
import { MEMORY_URL } from "@/lib/agent/memory";
import { packageItemsText, type ProductSearchRow } from "@/lib/agent/product-search";
import { getOfficialBudgetUrl } from "@/lib/agent/proposals";

type Row = Record<string, unknown>;

const text = (value: unknown) => (typeof value === "string" && value ? value : null);

const joined = (...parts: unknown[]) => parts.map(text).filter(Boolean).join(" · ");

type StoredPrice = { hasProducts: boolean; net: number; profit?: number | null };

// Una opción guardada de findMatchingBudgets: su precio sin IVA y su ganancia.
const storedOption = (row: Row, hasProducts: boolean) =>
  Array.isArray(row.prices)
    ? (row.prices as StoredPrice[]).find((price) => price.hasProducts === hasProducts)
    : undefined;

const profitText = (option: StoredPrice | undefined) =>
  typeof option?.profit === "number" ? `Ganancia ${formatMoney(option.profit)}` : null;

// Uno que suma otras líneas de equipo no es el mismo servicio: va primero.
const otherTeamText = (row: Row) =>
  Array.isArray(row.team) && row.team.length
    ? `No es igual, suma ${row.team.map((line) => String(line).split(" · ")[0]).join(", ")}`
    : null;

// Una fila de searchProducts: un producto o un paquete con sus productos.
const productRow = (row: Row) => row as ProductSearchRow;

const isActiveOfficial = (row: Row) => (row.official as { status?: string } | null)?.status === "ACTIVE";

// Cómo se muestra cada tipo de lista: título, detalle, importe y a dónde lleva.
// Un presupuesto guardado (budget) se abre en el Sheet del chat; el resto, con
// un link (href).
export const LIST_KINDS: Record<
  string,
  {
    title: string;
    primary: (row: Row) => string | null;
    href?: (row: Row) => string | null;
    budget?: (row: Row) => string | null;
    detail: (row: Row) => string;
    amount?: (row: Row) => unknown;
  }
> = {
  budgets: {
    title: "Presupuestos",
    primary: (row) => text(row.name),
    budget: (row) => text(row.slug),
    detail: (row) => joined(row.description, Array.isArray(row.categories) ? row.categories.join(", ") : null),
  },
  matchingBudgets: {
    title: "Presupuestos iguales · sin IVA",
    primary: (row) => text(row.name),
    budget: (row) => text(row.slug),
    detail: (row) => {
      const withProducts = storedOption(row, true);
      return joined(
        otherTeamText(row),
        profitText(storedOption(row, false)),
        withProducts === undefined ? "Sin opción con productos" : `Con productos ${formatMoney(withProducts.net)} + IVA`,
        isActiveOfficial(row) ? "Precio oficial vigente" : null
      );
    },
    amount: (row) => storedOption(row, false)?.net,
  },
  products: {
    title: "Productos y paquetes · sin IVA",
    primary: (row) => {
      const item = productRow(row);
      return item.type === "package" ? `Paquete ${item.package_name}` : productLineName(item);
    },
    detail: (row) => {
      const item = productRow(row);
      return item.type === "package" ? packageItemsText(item.items) : "Producto";
    },
    amount: (row) => {
      const item = productRow(row);
      return item.type === "package" ? item.total : item.unit_price;
    },
  },
  emails: {
    title: "Correos",
    primary: (row) => `${row.unread ? "● " : ""}${text(row.subject) ?? "(Sin asunto)"}`,
    detail: (row) => joined(row.from, row.when, `${row.mailbox}@`, row.answered ? "Respondido" : null),
  },
  officialBudgets: {
    title: "Presupuestos oficiales",
    primary: (row) => text(row.name),
    href: (row) => (text(row.id) ? getOfficialBudgetUrl(String(row.id)) : null),
    detail: (row) => `Versión ${row.version} · ${row.status === "ACTIVE" ? "vigente" : "archivado"}`,
  },
  jobs: {
    title: "Trabajos",
    primary: (row) => text(row.name),
    href: (row) => `/dashboard/jobs/${row.id}`,
    detail: (row) => joined(row.status, row.location, row.sourceBudget),
  },
  employees: {
    title: "Empleadas",
    primary: (row) => text(row.name),
    href: (row) => `/dashboard/employees/${row.id}`,
    detail: (row) => (row.isActive ? "Activa" : "Inactiva"),
    amount: (row) => row.hourlyRate,
  },
  visits: {
    title: "Visitas",
    primary: (row) => text(row.job),
    detail: (row) =>
      joined(row.scheduledStart, row.status, Array.isArray(row.employees) ? row.employees.join(", ") : null),
  },
  clientPayments: {
    title: "Cobros",
    primary: (row) => text(row.job),
    detail: (row) => joined(row.paymentDate, row.status, row.reference),
    amount: (row) => row.amount,
  },
  operationalCosts: {
    title: "Costes",
    primary: (row) => text(row.category),
    detail: (row) => joined(row.costDate, row.job, row.employee, row.status),
    amount: (row) => row.amount,
  },
  memories: {
    title: "Memoria",
    primary: (row) => text(row.text),
    href: () => MEMORY_URL,
    detail: (row) => joined(row.kindLabel, text(row.expiresAt) ? `Vence ${String(row.expiresAt).slice(0, 10)}` : null),
  },
  invoices: {
    title: "Facturas",
    primary: (row) => text(row.name),
    detail: (row) =>
      row.section === "draft"
        ? joined(row.cfe, row.state)
        : joined(row.cfe, row.number, row.issueDate, row.annulled ? "Anulada" : row.status),
    amount: (row) => row.total,
  },
  billingClients: {
    title: "Clientes de facturas",
    primary: (row) => text(row.name),
    detail: (row) => joined(row.document, row.address, row.lastCfe, row.lastIssueDate),
    amount: (row) => row.total,
  },
  employeePayments: {
    title: "Pagos a empleadas",
    primary: (row) => text(row.employee),
    detail: (row) => joined(row.paymentDate, row.status),
    amount: (row) => row.amount,
  },
};
