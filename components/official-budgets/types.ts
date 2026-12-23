import type { OfficialLines } from "@/lib/official-budgets/lines";

export type OfficialBudgetStatus = "ACTIVE" | "ARCHIVED";

// Las líneas de equipo, transporte y productos salen de calculationMetadata.
export type OfficialBudgetOptionDto = OfficialLines & {
  id: string;
  position: number;
  hasProducts: boolean;
  visits: number;
  visitType: "days" | "week" | "month";
  hoursPerVisit: number;
  employees: number;
  effectiveMonthlyVisits: number;
  monthlyWorkload: number;
  weeklyMultiplier: number;
  nominalHour: number;
  nominalSalary: number;
  incidenceContributionPercent: number;
  companyContributionPercent: number;
  personalContributionPercent: number;
  transportationCost: number;
  productsCost: number;
  productsIvaPercent: number;
  productsRevenuePercent: number;
  serviceRevenuePercent: number;
  ivaPercent: number;
  // IRAE en % del precio sin IVA; null en una versión publicada sin IRAE.
  iraePercent: number | null;
  // Licencia (% de la mano de obra) y gastos generales ($ por hora), de
  // calculationMetadata. null en una versión publicada sin ellos.
  leavePercent: number | null;
  leaveAmount: number;
  overheadPerHour: number | null;
  overheadAmount: number;
  netPrice: number;
  ivaAmount: number;
  finalPrice: number;
  hourlyPrice: number;
  calculatedLaborCost: number;
  calculatedPersonalContribution: number;
  calculatedIncidenceContribution: number;
  calculatedCompanyContribution: number;
  calculatedContributionsTotal: number;
  calculatedServiceCostBasis: number;
  calculatedServiceRevenue: number;
  calculatedProductsRevenue: number;
  calculatedProductsNetPrice: number;
  calculatedNetPrice: number;
  calculatedIvaAmount: number;
  calculatedFinalPrice: number;
};

export type OfficialBudgetVersionDto = {
  id: string;
  version: number;
  serviceName: string;
  serviceDescription: string | null;
  currency: string;
  publishedAt: string;
  sourceBudgetUpdatedAt: string;
  publishedBy: { name: string | null; email: string | null };
  serviceCategories: { name: string }[];
  options: OfficialBudgetOptionDto[];
};

export type OfficialBudgetListItemDto = {
  id: string;
  status: OfficialBudgetStatus;
  sourceBudgetName: string;
  sourceBudgetSlug: string;
  currentVersion: number;
  publishedAt: string;
  archivedAt: string | null;
  sourceBudget: { name: string; slug: string } | null;
};

export type OfficialBudgetRowOptionDto = {
  hasProducts: boolean;
  visits: number;
  visitType: "days" | "week" | "month";
  hoursPerVisit: number;
  employees: number;
  // Todo el equipo, con las líneas sumadas.
  people: number;
  productsCost: number;
  netPrice: number;
  ivaAmount: number;
  finalPrice: number;
  hourlyPrice: number;
};

// Una fila de la lista: el oficial con su versión vigente.
export type OfficialBudgetRowDto = OfficialBudgetListItemDto & {
  versionPublishedAt: string;
  // Piso de costo con los valores de hoy (solo activos). belowCost: "Bajo costo".
  costFloor: { belowCost: boolean; floorHourly: number; serviceHourly: number } | null;
  options: OfficialBudgetRowOptionDto[];
};

export type OfficialBudgetListDto = {
  rows: OfficialBudgetRowDto[];
  counts: Record<OfficialBudgetStatus, number>;
};

export type OfficialBudgetDetailDto = OfficialBudgetListItemDto & {
  versions: OfficialBudgetVersionDto[];
};
