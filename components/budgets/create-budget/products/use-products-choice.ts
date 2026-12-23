"use client";

import { useState } from "react";
import { useController, useFormContext } from "react-hook-form";

import {
  productsChoiceValues,
  readProductsChoice,
  type ProductsChoice,
} from "@/components/budgets/create-budget/products/products-choice";
import type { BudgetFormValues } from "@/schemas/BudgetSchema";

// Una por formulario: en el celular la tarjeta se desmonta al cambiar de paso.
const keptByForm = new WeakMap<object, ProductsChoice>();

export type ProductLineField = "name" | "presentation" | "quantity" | "unit_price";

export const useProductsChoice = () => {
  const { clearErrors, control, formState, setValue, trigger } = useFormContext<BudgetFormValues>();
  // useController deja los dos campos registrados: sin eso, Deshacer no los toca.
  const { field: itemsField } = useController({ control, name: "product_items" });
  const { field: priceField } = useController({ control, name: "products_price" });
  const [kept, setKept] = useState(() => keptByForm.get(control));
  const choice = readProductsChoice({ product_items: itemsField.value, products_price: priceField.value }, kept);
  const itemErrors = formState.errors.product_items;

  // edited: la línea y el campo recién escritos, para validar solo eso.
  const apply = (next: ProductsChoice, edited?: { field: ProductLineField; index: number }) => {
    keptByForm.set(control, next);
    setKept(next);
    const values = productsChoiceValues(next);
    setValue("product_items", values.product_items, { shouldDirty: true });
    setValue("products_price", values.products_price, { shouldDirty: true, shouldValidate: true });
    if (!values.product_items) clearErrors("product_items");
    else if (itemErrors) void trigger("product_items");
    else if (edited) void trigger(`product_items.${edited.index}.${edited.field}`);
  };

  return { apply, choice, itemErrors, priceError: formState.errors.products_price };
};

export type ProductsChoiceState = ReturnType<typeof useProductsChoice>;
