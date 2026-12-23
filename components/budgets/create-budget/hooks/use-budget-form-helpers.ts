"use client";

import { useEffect } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";

import { calculateBudgetTotals } from "@/lib/budget-calculations";
import { productsCostOf, transportCostOf } from "@/lib/budget-lines";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// El precio guardado es el final con productos, como el formulario anterior. El
// transporte y los productos por líneas dejan su suma en el número suelto.
export const useBudgetPriceSync = (form: UseFormReturn<BudgetFormValues>) => {
  const values = useWatch({ control: form.control });

  useEffect(() => {
    const price = Number(calculateBudgetTotals(values).totalFinalWithProducts.toFixed(2));
    if (form.getValues("price") !== price) form.setValue("price", price);
    const transport = transportCostOf(values);
    if (values.transport_items && form.getValues("transportation_cost") !== transport) form.setValue("transportation_cost", transport);
    const products = productsCostOf(values);
    if (values.product_items && form.getValues("products_price") !== products) form.setValue("products_price", products);
  }, [form, values]);
};

const hasText = (value: unknown) => String(value ?? "").trim() !== "";

// Una línea sin nombre y sin monto (extra, transporte, producto o rol) es una
// fila que se agregó y no se usó: se descarta al guardar.
export const dropEmptyLines = (form: UseFormReturn<BudgetFormValues>) => {
  const { extras, product_items: products, team, transport_items: transport } = form.getValues();
  const keptExtras = (extras ?? []).filter((extra) => hasText(extra.name) || Number(extra.amount) > 0);
  if (keptExtras.length !== (extras ?? []).length) form.setValue("extras", keptExtras);
  const keptTeam = (team ?? []).filter((line) => hasText(line.role) || Number(line.hours_per_visit) > 0);
  if (keptTeam.length !== (team ?? []).length) form.setValue("team", keptTeam);
  const keptTransport = transport?.filter((item) => hasText(item.name) || Number(item.amount) > 0);
  if (keptTransport && keptTransport.length !== transport?.length) form.setValue("transport_items", keptTransport);
  const keptProducts = products?.filter((item) => hasText(item.name) || Number(item.unit_price) > 0);
  if (keptProducts && keptProducts.length !== products?.length) form.setValue("product_items", keptProducts);
};
