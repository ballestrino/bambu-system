import { Calculator, ReceiptText } from "lucide-react";

import {
  agentNavItem,
  dashboardNavGroups,
  type DashboardNavItem,
} from "@/components/dashboard/dashboard-nav";

export type HomeShortcut = Pick<DashboardNavItem, "badge" | "icon" | "title" | "url">;

const navItem = (url: string): HomeShortcut[] =>
  dashboardNavGroups.flatMap((group) => group.items).filter((item) => item.url === url);

// Lo de todos los días. Las secciones salen de la barra lateral; las dos
// altas ("Nuevo…") no están en ella y llevan el icono de su sección.
export const dailyShortcuts: HomeShortcut[] = [
  { title: "Nuevo presupuesto", url: "/dashboard/budgets/create", icon: Calculator },
  ...navItem("/dashboard/calendar"),
  ...navItem("/dashboard/jobs"),
  agentNavItem,
  { title: "Nueva factura", url: "/dashboard/billing/new", icon: ReceiptText },
  ...navItem("/dashboard/web-forms"),
];

// "Inicio" acá adentro no diría a dónde va: lleva el título de esa página.
const homeTitles: Record<string, string> = { "/dashboard": "Hoy en Bambú" };

// El resto de la barra lateral: una sección nueva aparece sola.
export const homeSections: { label: string; items: HomeShortcut[] }[] = dashboardNavGroups
  .map((group) => ({
    label: group.label,
    items: group.items
      .filter((item) => !dailyShortcuts.some((daily) => daily.url === item.url))
      .map((item) => ({ ...item, title: homeTitles[item.url] ?? item.title })),
  }))
  .filter((group) => group.items.length > 0);
