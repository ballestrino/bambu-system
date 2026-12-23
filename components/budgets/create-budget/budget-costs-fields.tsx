"use client";

import { BudgetExtrasField } from "@/components/budgets/create-budget/budget-extras-field";
import { BudgetOverheadField } from "@/components/budgets/create-budget/budget-overhead-field";
import { BudgetProductsField } from "@/components/budgets/create-budget/products/budget-products-field";
import { BudgetTransportField } from "@/components/budgets/create-budget/budget-transport-field";

export const BudgetCostsFields = () => (
  <div className="flex flex-col gap-[18px]">
    <BudgetTransportField />
    <BudgetOverheadField />
    <BudgetExtrasField />
    <BudgetProductsField />
  </div>
);
