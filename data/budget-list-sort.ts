import "server-only"

import type { Prisma } from "@prisma/client"

import type { BudgetListSort } from "@/components/budgets/interfaces/budget-filters"
import { generatorBudgetListInclude } from "@/components/budgets/interfaces/generator-budget"
import { db } from "@/lib/db"

type SortField = "price_margin" | "cost_markup"

const SORTS: Record<Exclude<BudgetListSort, "updated">, { field: SortField; direction: 1 | -1 }> = {
    price_margin_asc: { field: "price_margin", direction: 1 },
    price_margin_desc: { field: "price_margin", direction: -1 },
    cost_markup_asc: { field: "cost_markup", direction: 1 },
    cost_markup_desc: { field: "cost_markup", direction: -1 },
}

type Candidate = {
    id: string
    updatedAt: Date
    budgetOptions: { has_products: boolean; price_margin: number | null; cost_markup: number | null }[]
}

// El porcentaje de la columna "Ganancia": la opción sin productos (o la única).
const sortValue = (budget: Candidate, field: SortField) => {
    const base = budget.budgetOptions.find((option) => !option.has_products) ?? budget.budgetOptions[0]
    return base?.[field] ?? null
}

// Prisma no ordena un presupuesto por un campo de sus opciones: se leen los ids
// con sus porcentajes, se ordenan acá (sin porcentaje al final, empates por
// actualización) y se trae la página. Son unos cientos de filas chicas.
export const findBudgetPageSortedByMargin = async (
    where: Prisma.BudgetWhereInput,
    sort: Exclude<BudgetListSort, "updated">,
    page: number,
    limit: number
) => {
    const { field, direction } = SORTS[sort]
    const candidates: Candidate[] = await db.budget.findMany({
        where,
        select: {
            id: true,
            updatedAt: true,
            budgetOptions: { select: { has_products: true, price_margin: true, cost_markup: true } },
        },
    })
    const ordered = candidates
        .map((budget) => ({ budget, value: sortValue(budget, field) }))
        .sort((left, right) => {
            if (left.value === null || right.value === null) {
                if (left.value === right.value) return right.budget.updatedAt.getTime() - left.budget.updatedAt.getTime()
                return left.value === null ? 1 : -1
            }
            return (left.value - right.value) * direction || right.budget.updatedAt.getTime() - left.budget.updatedAt.getTime()
        })
    const ids = ordered.slice((page - 1) * limit, page * limit).map(({ budget }) => budget.id)
    const budgets = await db.budget.findMany({ where: { id: { in: ids } }, include: generatorBudgetListInclude })
    const byId = new Map(budgets.map((budget) => [budget.id, budget]))
    return ids.flatMap((id) => byId.get(id) ?? [])
}
