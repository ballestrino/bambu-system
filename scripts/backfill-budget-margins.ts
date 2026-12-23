// Completa price_margin y cost_markup de las opciones guardadas con su precio
// y sus costos (storedOptionMarginColumns). No escribe ningún otro campo: el
// precio, la ganancia y el modo quedan como están, y al final se comprueba que
// la suma de precios no cambió. Sin --apply solo muestra lo que haría.
//
//   pnpm exec tsx scripts/backfill-budget-margins.ts           (prueba)
//   pnpm exec tsx scripts/backfill-budget-margins.ts --apply   (escribe)
import { PrismaClient } from "@prisma/client";

import { storedOptionMarginColumns } from "../lib/budget-option-margins";

const db = new PrismaClient();
const apply = process.argv.includes("--apply");

const priceFingerprint = async () => {
  const rows = await db.budgetOption.findMany({ select: { id: true, price: true }, orderBy: { id: "asc" } });
  return { count: rows.length, sum: rows.reduce((total, row) => total + row.price, 0), rows };
};

const main = async () => {
  const host = (process.env.DATABASE_URL ?? "").match(/@([^/:?]+)/)?.[1] ?? "?";
  console.log(`Base: ${host} · ${apply ? "ESCRIBE" : "prueba, no escribe"}`);

  const before = await priceFingerprint();
  const options = await db.budgetOption.findMany();
  const updates = options
    .map((option) => ({ option, columns: storedOptionMarginColumns(option) }))
    .filter(({ option, columns }) => option.price_margin !== columns.price_margin || option.cost_markup !== columns.cost_markup);

  // La ganancia guardada contra la del precio: avisa si alguna no coincide.
  const mismatched = options.filter((option) => {
    const net = option.price / (1 + (option.iva || 22) / 100);
    const columns = storedOptionMarginColumns(option);
    if (columns.price_margin === null || option.profit === null) return false;
    return Math.abs((columns.price_margin / 100) * net - option.profit) > 1;
  });

  console.log(`Opciones: ${options.length} · a completar: ${updates.length} · ganancia guardada distinta (> $ 1): ${mismatched.length}`);
  mismatched.slice(0, 10).forEach((option) => console.log(`  ${option.budgetId} ${option.has_products ? "con productos" : "sin productos"}`));

  if (apply) {
    for (const { option, columns } of updates) {
      await db.budgetOption.update({ where: { id: option.id }, data: columns, select: { id: true } });
    }
  }

  const after = await priceFingerprint();
  const samePrices =
    before.count === after.count && before.rows.every((row, index) => after.rows[index]?.price === row.price);
  console.log(`Precios: ${before.count} opciones, suma ${before.sum.toFixed(2)} → ${after.sum.toFixed(2)} · ${samePrices ? "sin cambios" : "CAMBIARON"}`);
  if (!samePrices) process.exitCode = 1;
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
