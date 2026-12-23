import type { MarginWarningLevel } from "@/lib/budget-margin-level"

// Orden de la lista: por actualización (siempre fue así) o por cualquiera de
// los dos porcentajes de la opción sin productos.
export const BUDGET_LIST_SORTS = ["updated", "price_margin_asc", "price_margin_desc", "cost_markup_asc", "cost_markup_desc"] as const
export type BudgetListSort = (typeof BUDGET_LIST_SORTS)[number]

export interface BudgetFilters { 
    catIds?: string[]
    query?: string
    limit: number
    page?: number
    // Sin estado son todos; oficial es un generador con presupuesto oficial.
    status?: "official" | "draft"

    // General
    startDate?: string
    endDate?: string
    hasProducts?: boolean

    // Prices
    minPrice?: number
    maxPrice?: number
    minProfit?: number
    maxProfit?: number
    // En %: ganancia ÷ precio sin IVA y ganancia ÷ costo, de cualquier opción.
    minPriceMargin?: number
    maxPriceMargin?: number
    minCostMarkup?: number
    maxCostMarkup?: number
    // Nivel del aviso de margen bajo (cortes de Configuración), de cualquier opción.
    marginLevel?: MarginWarningLevel
    sort?: BudgetListSort
    minNominalHour?: number
    maxNominalHour?: number

    // Visits
    minVisits?: number
    maxVisits?: number
    minHoursPerVisit?: number
    maxHoursPerVisit?: number
    visitTypes?: string[] // VisitType enum
}