"use server";

import { getBudgetAdminSession } from "@/lib/budget-admin";
import { slugifyBudgetName } from "@/lib/budget-slug";
import { db } from "@/lib/db";
import { BudgetIdSchema } from "@/schemas/BudgetSchema";
import { readBudgetExtras } from "@/lib/budget-extras";
import { readProductItems, readTransportItems } from "@/lib/budget-lines";
import { readBudgetTeam } from "@/lib/budget-team";

const findUniqueSlug = async (base: string) => {
    let candidate = base;
    let attempt = 2;

    while (await db.budget.findUnique({ where: { slug: candidate }, select: { id: true } })) {
        candidate = `${base}-${attempt}`;
        attempt += 1;
    }

    return candidate;
};

// Any admin duplicates any budget (they are shared); the copy is theirs.
export const duplicateBudget = async (budgetId: string) => {
    const admin = await getBudgetAdminSession();

    if ("error" in admin) {
        return { error: admin.error };
    }

    const validatedId = BudgetIdSchema.safeParse(budgetId);

    if (!validatedId.success) {
        return { error: "Presupuesto inválido" };
    }

    try {
        const original = await db.budget.findUnique({
            where: { id: validatedId.data },
            include: {
                budgetOptions: true,
                budgetCategory: { select: { id: true } },
            },
        });

        if (!original) {
            return { error: "Presupuesto no encontrado" };
        }

        const newName = `${original.name} (copia)`;
        const baseSlug = slugifyBudgetName(newName);
        const slug = await findUniqueSlug(baseSlug);

        const budget = await db.budget.create({
            data: {
                name: newName,
                description: original.description,
                slug,
                userId: admin.session.user.id,
                budgetCategory: original.budgetCategory.length > 0
                    ? { connect: original.budgetCategory.map(({ id }) => ({ id })) }
                    : undefined,
                budgetOptions: {
                    create: original.budgetOptions.map((option) => ({
                        has_products: option.has_products,
                        visits: option.visits,
                        visit_type: option.visit_type,
                        hours_per_visit: option.hours_per_visit,
                        nominal_hour: option.nominal_hour,
                        nominal_salary: option.nominal_salary,
                        employees: option.employees,
                        team: readBudgetTeam(option.team),
                        incidence_contribution: option.incidence_contribution,
                        company_contribution: option.company_contribution,
                        personal_contribution: option.personal_contribution,
                        bse_contribution: option.bse_contribution,
                        irae_percent: option.irae_percent,
                        leave_contribution: option.leave_contribution,
                        overhead_per_hour: option.overhead_per_hour,
                        transportation_cost: option.transportation_cost,
                        products_price: option.products_price,
                        products_iva: option.products_iva,
                        extras: readBudgetExtras(option.extras),
                        transport_items: readTransportItems(option.transport_items) ?? undefined,
                        product_items: readProductItems(option.product_items) ?? undefined,
                        products_revenue_percent: option.products_revenue_percent,
                        revenue_percent: option.revenue_percent,
                        margin_mode: option.margin_mode,
                        price: option.price,
                        profit: option.profit,
                        price_margin: option.price_margin,
                        cost_markup: option.cost_markup,
                        iva: option.iva,
                    })),
                },
            },
        });

        return { success: "exito", budget };
    } catch (error) {
        console.error("Error duplicating budget:", error);
        return { error: "Error al duplicar el presupuesto" };
    }
};
