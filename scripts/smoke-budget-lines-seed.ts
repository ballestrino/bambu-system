import bcrypt from "bcryptjs";

import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { buildBudgetOptionRows } from "@/lib/budget-option-rows";
import { db } from "@/lib/db";
import { buildOfficialVersionData } from "@/lib/official-budgets/persistence";
import { createOfficialBudgetSnapshot } from "@/lib/official-budgets/snapshot";
import { defaultBudgetValues, type BudgetFormValues } from "@/schemas/BudgetSchema";

// Datos ficticios para probar los presupuestos por líneas (83 a 88) en un
// Postgres local descartable: uno de antes, con montos sueltos y por recargo
// sobre costo, y uno con vidriero, supervisora, dos transportes y productos,
// publicado como oficial. Se niega a correr contra otra base.
// DATABASE_URL=postgresql://…@localhost:…/… pnpm exec tsx scripts/smoke-budget-lines-seed.ts
// Usuario de prueba: smoke-lineas@bambu.test / smoke-lineas-2026
const EMAIL = "smoke-lineas@bambu.test";
const PASSWORD = "smoke-lineas-2026";

const old: BudgetFormValues = {
  ...defaultBudgetValues,
  name: "Oficina de antes 2 veces por semana",
  visits: 2,
  hours_per_visit: 3,
  nominal_hour: 220,
  transportation_cost: 449.28,
  products_price: 1000,
  leave_contribution: null,
  overhead_per_hour: null,
  margin_mode: "cost_markup",
  revenue_percent: 66,
};

const lines: BudgetFormValues = {
  ...defaultBudgetValues,
  name: "Edificio con vidriero y supervisora",
  visits: 3,
  hours_per_visit: 4,
  employees: 2,
  revenue_percent: 45.454545,
  team: [
    { role: "Vidriero", employees: 1, hours_per_visit: 4, nominal_hour: 450, visits: 1, visit_type: "month" },
    { role: "Supervisora", employees: 1, hours_per_visit: 1, nominal_hour: 320, visits: 1, visit_type: "week" },
  ],
  transport_items: [
    { name: "Traslado de productos", amount: 1800 },
    { name: "Viáticos", amount: 200 },
  ],
  product_items: [
    { product_id: null, package_name: null, name: "Agua lavandina", presentation: "5 L", quantity: 2, unit_price: 187.7 },
    { product_id: null, package_name: null, name: "Guantes de goma", presentation: "Talle 8", quantity: 1.5, unit_price: 160.66 },
  ],
};

const main = async () => {
  const url = process.env.DATABASE_URL ?? "";
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) throw new Error("Solo corre contra un Postgres local");

  const user = await db.user.upsert({
    create: { email: EMAIL, emailVerified: new Date(), name: "Prueba Líneas", password: await bcrypt.hash(PASSWORD, 10), role: "ADMIN" },
    update: {},
    where: { email: EMAIL },
  });

  for (const [slug, draft] of [["oficina-de-antes", old], ["edificio-con-vidriero", lines]] as const) {
    const price = Number(calculateBudgetTotals(draft).totalFinalWithProducts.toFixed(2));
    await db.budget.deleteMany({ where: { slug, officialBudget: null } });
    const budget = await db.budget.create({
      data: { name: draft.name, slug, userId: user.id, budgetOptions: { create: buildBudgetOptionRows({ ...draft, price }) } },
      include: { budgetOptions: true, budgetCategory: true },
    });
    if (draft !== lines) continue;
    await db.officialBudget.create({
      data: {
        createdById: user.id,
        sourceBudgetId: budget.id,
        sourceBudgetName: budget.name,
        sourceBudgetSlug: budget.slug,
        versions: { create: buildOfficialVersionData(createOfficialBudgetSnapshot(budget), 1, user.id) },
      },
    });
  }
  console.log(`Listo: ${EMAIL}`);
};

main().finally(() => db.$disconnect());
