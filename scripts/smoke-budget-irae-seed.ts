import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { buildBudgetOptionRows } from "@/lib/budget-option-rows";
import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { defaultBudgetValues, type BudgetFormValues } from "@/schemas/BudgetSchema";

// Datos ficticios para probar el IRAE (feature 80) en un Postgres local
// descartable: un presupuesto guardado antes del IRAE (irae_percent null), con
// productos. Se niega a correr contra otra base.
// DATABASE_URL=postgresql://…@localhost:…/… pnpm exec tsx scripts/smoke-budget-irae-seed.ts
// Usuario de prueba: smoke-irae@bambu.test / smoke-irae-2026
const EMAIL = "smoke-irae@bambu.test";
const PASSWORD = "smoke-irae-2026";

const main = async () => {
  const url = process.env.DATABASE_URL ?? "";
  if (!/localhost|127\.0\.0\.1/.test(url)) throw new Error("Solo corre contra un Postgres local");

  const user = await db.user.upsert({
    create: { email: EMAIL, emailVerified: new Date(), name: "Smoke IRAE", password: await bcrypt.hash(PASSWORD, 10), role: "ADMIN" },
    update: {},
    where: { email: EMAIL },
  });

  const values: BudgetFormValues = {
    ...defaultBudgetValues,
    name: "Oficina antes del IRAE",
    visits: 2,
    hours_per_visit: 4,
    transportation_cost: 450,
    products_price: 1500,
    products_revenue_percent: 15,
    revenue_percent: 45,
    irae_percent: null,
  };
  const price = Number(calculateBudgetTotals(values).totalFinalWithProducts.toFixed(2));
  await db.budget.upsert({
    create: {
      slug: "oficina-antes-del-irae",
      name: values.name,
      userId: user.id,
      budgetOptions: { create: buildBudgetOptionRows({ ...values, price }) },
    },
    update: {},
    where: { slug: "oficina-antes-del-irae" },
  });
  process.stdout.write(`seeded ${EMAIL} and /dashboard/budgets/budget/oficina-antes-del-irae\n`);
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
