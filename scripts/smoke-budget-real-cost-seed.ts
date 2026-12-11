import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { buildBudgetOptionRows } from "@/lib/budget-option-rows";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { buildOfficialVersionData } from "@/lib/official-budgets/persistence";
import { createOfficialBudgetSnapshot } from "@/lib/official-budgets/snapshot";
import { defaultBudgetValues, type BudgetFormValues } from "@/schemas/BudgetSchema";

// Datos ficticios para probar el costo real (feature 81) en un Postgres local
// descartable: un presupuesto de antes (hora $ 220, sin licencia ni gastos
// generales) publicado como oficial a $ 60.000 por 8 horas 5 veces por semana.
// Se niega a correr contra otra base.
// DATABASE_URL=postgresql://…@localhost:…/… pnpm exec tsx scripts/smoke-budget-real-cost-seed.ts
// Usuario de prueba: smoke-costo@bambu.test / smoke-costo-2026
const EMAIL = "smoke-costo@bambu.test";
const PASSWORD = "smoke-costo-2026";
const SLUG = "oficina-8-horas-5-veces";

const main = async () => {
  const url = process.env.DATABASE_URL ?? "";
  if (!/localhost|127\.0\.0\.1/.test(url)) throw new Error("Solo corre contra un Postgres local");

  const user = await db.user.upsert({
    create: { email: EMAIL, emailVerified: new Date(), name: "Smoke costo", password: await bcrypt.hash(PASSWORD, 10), role: "ADMIN" },
    update: {},
    where: { email: EMAIL },
  });

  const values: BudgetFormValues = {
    ...defaultBudgetValues,
    name: "Oficina/Edificio 8 horas 5 veces por semana",
    visits: 5,
    hours_per_visit: 8,
    nominal_hour: 220,
    transportation_cost: 1123.2,
    products_price: 0,
    leave_contribution: null,
    overhead_per_hour: null,
    revenue_percent: 0,
  };
  // El margen que da $ 60.000 sin IVA con el IRAE.
  const cost = calculateBudgetTotals(values).costBasisNoProducts;
  values.revenue_percent = ((60000 * 0.97) / cost - 1) * 100;
  const price = Number(calculateBudgetTotals(values).totalFinalWithProducts.toFixed(2));
  const budget = await db.budget.upsert({
    create: { slug: SLUG, name: values.name, userId: user.id, budgetOptions: { create: buildBudgetOptionRows({ ...values, price }) } },
    update: {},
    where: { slug: SLUG },
    include: { budgetOptions: true, budgetCategory: true },
  });

  const snapshot = createOfficialBudgetSnapshot(budget);
  await db.officialBudget.upsert({
    create: {
      sourceBudgetId: budget.id,
      sourceBudgetName: budget.name,
      sourceBudgetSlug: budget.slug,
      createdById: user.id,
      versions: { create: buildOfficialVersionData(snapshot, 1, user.id) },
    },
    update: {},
    where: { sourceBudgetId: budget.id },
  });
  process.stdout.write(`seeded ${EMAIL}, /dashboard/budgets/budget/${SLUG} and its official budget\n`);
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
